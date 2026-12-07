const os = require('os');
const express = require('express');
const redis = require('redis');

const app = express();
const redisClient = redis.createClient({ host: 'redis', port: 6379 });
redisClient.on('error', (error) => console.error(error.message));

app.get('/', (request, response) => {
  redisClient.incr('numVisits', (error, visits) => {
    if (error) {
      response.status(503).send('Redis indisponivel');
      return;
    }

    response.send(`${os.hostname()}: Number of visits is: ${visits}`);
  });
});

app.listen(5000, () => console.log('Listening on port 5000'));
