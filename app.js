const express = require("express");
var path = require("path");
const bodyParser = require("body-parser");
const multer = require("multer");
require("dotenv").config();

const app = express();
global.__basedir = __dirname;
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));


app.use('/assets', express.static(path.join(__dirname, 'assets')));

const api = require("./routes/api");
app.use("/api", api);

app.listen(process.env.PORT, () => {
  console.log("Server is running on port 5000");
});
