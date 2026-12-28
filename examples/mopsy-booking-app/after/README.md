# Mopsy booking app

A small home-cleaning booking app, built with AI.

    npm install
    npm start

Then open http://localhost:3000 and log in as dana@example.com / demo-dana.

To run the tests:

    npm test

Before going live:

- Remove the demo logins in `server/db.js`. The owner's password is in the code.
- Set `APP_SECRET` to a long random value, so people stay logged in when the app restarts.
