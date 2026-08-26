require("dotenv").config();

import app from "./app";
const debug = require("debug")("app:server");

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    debug(
        `PeopleMed API running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode`,
    );
});
