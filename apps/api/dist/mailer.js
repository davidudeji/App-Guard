"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMailer = createMailer;
exports.sendAppGuardEmail = sendAppGuardEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
function createMailer() {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT ?? 587);
    const from = process.env.SMTP_FROM;
    if (!host || !from || !Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("SMTP delivery is not configured.");
    }
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASSWORD;
    if ((user && !pass) || (!user && pass)) {
        throw new Error("SMTP_USER and SMTP_PASSWORD must be configured together.");
    }
    return nodemailer_1.default.createTransport({
        host,
        port,
        secure: process.env.SMTP_SECURE === "true",
        ...(user && pass ? { auth: { user, pass } } : {}),
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 10000,
    });
}
async function sendAppGuardEmail(to, subject, text) {
    const from = process.env.SMTP_FROM;
    if (!from)
        throw new Error("SMTP delivery is not configured.");
    await createMailer().sendMail({ from, to, subject, text });
}
