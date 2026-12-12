const app = require('./app');

const port = Number(process.env.PORT || 5000);

app.listen(port, () => {
  console.log(`Sweety API listening on port ${port}`);
}).on('error', () => {
  console.error(`Could not start the Sweety API on port ${port}.`);
  process.exitCode = 1;
});
