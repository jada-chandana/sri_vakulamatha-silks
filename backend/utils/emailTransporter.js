import "dotenv/config";
import nodemailer from "nodemailer";

const email = process.env.EMAIL_USER?.trim();
const appPassword = process.env.EMAIL_APP_PASSWORD?.replace(/\s/g, "");

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: email,
    pass: appPassword
  }
});

export default transporter;