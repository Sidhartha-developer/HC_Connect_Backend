const mongoose = require('mongoose');

const uri = 'mongodb://worksidhardha_db_user:DxrxRT8wOkqIjBev@ac-pdtmxf6-shard-00-00.aignroi.mongodb.net:27017,ac-pdtmxf6-shard-00-01.aignroi.mongodb.net:27017,ac-pdtmxf6-shard-00-02.aignroi.mongodb.net:27017/hc_connect?ssl=true&replicaSet=atlas-teyden-shard-0&authSource=admin&retryWrites=true&w=majority&appName=SidhardhaWork';

mongoose
  .connect(uri)
  .then(() => {
    console.log('CONNECTED SUCCESSFULLY');
    process.exit(0);
  })
  .catch((err) => {
    console.error('FAILED:', err);
    process.exit(1);
  });