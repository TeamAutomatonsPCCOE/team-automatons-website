
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

const TEAM_INBOX = 'automatons.robotics@gmail.com';

/** Makes visitor text safe to place in the email's HTML. */
function escapeHtml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/** One line of plain text, for the subject: no line breaks to start new headers. */
function oneLine(value) {
    return value.replace(/[\r\n]+/g, ' ').trim();
}

export async function POST(req) {
    try {
        const body = await req.json();
        const fields = ['name', 'email', 'message'];
        if (!body || fields.some((field) => typeof body[field] !== 'string' || !body[field].trim())) {
            return NextResponse.json({ message: 'Please fill in your name, email and message.' }, { status: 400 });
        }
        const name = oneLine(body.name);
        const email = oneLine(body.email);
        const message = body.message;

        // The team inbox sends the mail itself, with a Gmail App Password in EMAIL_PASSWORD.
        // Without one nothing can be sent, so say so rather than report a send that never happened.
        if (!process.env.EMAIL_PASSWORD) {
            console.error('Contact form: EMAIL_PASSWORD is not set, so the message was not sent.');
            return NextResponse.json(
                { message: `The form can't send right now. Please email us at ${TEAM_INBOX}.` },
                { status: 503 },
            );
        }

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: TEAM_INBOX,
                pass: process.env.EMAIL_PASSWORD,
            },
        });

        const mailOptions = {
            from: email,
            to: TEAM_INBOX,
            // Replies go to the visitor; Gmail sends from the team's own address either way.
            replyTo: email,
            subject: `New Contact Form Submission from ${name}`,
            text: `
        Name: ${name}
        Email: ${email}
        
        Message:
        ${message}
      `,
            html: `
        <h3>New Contact Form Submission</h3>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <br/>
        <p><strong>Message:</strong></p>
        <p>${escapeHtml(message).replace(/\r?\n/g, '<br>')}</p>
      `
        };

        await transporter.sendMail(mailOptions);

        return NextResponse.json({ message: 'Message sent successfully' }, { status: 200 });
    } catch (error) {
        console.error('Email send error:', error);
        return NextResponse.json({ message: 'Failed to send message. Please try again.' }, { status: 500 });
    }
}
