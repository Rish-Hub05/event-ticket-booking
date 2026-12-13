import { createProductionApp } from './bootstrap';

createProductionApp()
  .then(({ app, config }) => {
    app.listen(config.port, () => console.log(`API listening on http://localhost:${config.port}`));
  })
  .catch((error) => {
    console.error('Failed to start server', error);
    process.exit(1);
  });
