const cron = require('node-cron');
const logger = require('../utils/logger');

const scheduledTasks = [];
const scheduleJob = (expression, task) => {
  const scheduled = cron.schedule(expression, task);
  scheduledTasks.push(scheduled);
  return scheduled;
};

const runJobs = () => {
  // ─── Expire subscriptions — every day at 00:05 ────────────
  scheduleJob('5 0 * * *', async () => {
    try {
      const subscriptionService = require('../modules/subscription/subscription.service');
      const count = await subscriptionService.expireSubscriptions();
      if (count > 0) logger.info(`[CRON] Expired ${count} subscriptions.`);
    } catch (err) {
      logger.error(`[CRON] Subscription expiry failed: ${err.message}`);
    }
  });

  // ─── Appointment reminders — every day at 09:00 ──────────
  // FIX M-4: Use Promise.allSettled for parallel email delivery — no sequential blocking
  scheduleJob('0 9 * * *', async () => {
    try {
      const appointmentRepo = require('../modules/appointment/appointment.repository');
      const { sendAppointmentNotificationEmail } = require('../utils/emailService');

      const upcoming = await appointmentRepo.getUpcomingReminders();
      if (upcoming.length === 0) return;

      const results = await Promise.allSettled(
        upcoming.map(async (appt) => {
          await sendAppointmentNotificationEmail(appt.user.email, appt.user.fullName, {
            status: 'reminder: tomorrow',
            date: appt.date.toDateString(),
            time: appt.timeSlot.start,
            vendorName: appt.vendor.clinicName,
          });
          await appointmentRepo.updateById(appt._id, { $set: { reminderSent: true } });
        })
      );

      const succeeded = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.filter((r) => r.status === 'rejected').length;
      logger.info(`[CRON] Appointment reminders: ${succeeded} sent, ${failed} failed.`);

      // Log individual failures
      results.forEach((r, i) => {
        if (r.status === 'rejected') {
          logger.error(`[CRON] Reminder failed for appt ${upcoming[i]._id}: ${r.reason?.message}`);
        }
      });
    } catch (err) {
      logger.error(`[CRON] Appointment reminders job failed: ${err.message}`);
    }
  });

  // ─── Reset monthly lead counts — 1st of every month at 00:01 ──
  scheduleJob('1 0 1 * *', async () => {
    try {
      const Vendor = require('../modules/vendor/vendor.model');
      const result = await Vendor.updateMany(
        {},
        { $set: { monthlyLeadsCount: 0, leadCountResetDate: new Date() } }
      );
      logger.info(`[CRON] Monthly lead counts reset for ${result.modifiedCount} vendors.`);
    } catch (err) {
      logger.error(`[CRON] Lead count reset failed: ${err.message}`);
    }
  });

  // ─── CRM follow-up notifications — every day at 08:00 ────
  // FIX M-4: Also parallelized
  scheduleJob('0 8 * * *', async () => {
    try {
      const { CRMRecord } = require('../modules/admin/crm.model');
      const { sendEmail } = require('../utils/emailService');

      const now = new Date();
      const endOfDay = new Date(now);
      endOfDay.setHours(23, 59, 59, 999);

      const due = await CRMRecord.find({
        nextFollowUp: { $gte: now, $lte: endOfDay },
        assignedTo: { $ne: null },
      }).populate('assignedTo', 'fullName email').lean();

      if (due.length === 0) return;

      const results = await Promise.allSettled(
        due
          .filter((r) => r.assignedTo?.email)
          .map((record) =>
            sendEmail({
              to: record.assignedTo.email,
              subject: `HC Connect – Follow-up due: ${record.contact.name}`,
              html: `<p>Dear ${record.assignedTo.fullName},</p>
                     <p>You have a follow-up due today for <strong>${record.contact.name}</strong>.</p>
                     <p>Stage: ${record.stage}</p>`,
            })
          )
      );

      const failed = results.filter((r) => r.status === 'rejected').length;
      logger.info(`[CRON] CRM follow-ups: ${results.length - failed} sent, ${failed} failed.`);
    } catch (err) {
      logger.error(`[CRON] CRM follow-up failed: ${err.message}`);
    }
  });

  logger.info('[CRON] All cron jobs scheduled.');
};

const stopAll = () => {
  scheduledTasks.splice(0).forEach((task) => task.stop());
  logger.info('[CRON] All cron jobs stopped.');
};

module.exports = { runJobs, stopAll };
