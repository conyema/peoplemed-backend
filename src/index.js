import "dotenv/config";
import Debug from "debug";
import app from "./app.js";

// const debug = require("debug")("app:server");
const debug = Debug("app:server");

if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not set. Refusing to start.");
    process.exit(1);
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    debug(
        `PeopleMed API running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode`,
    );
});
