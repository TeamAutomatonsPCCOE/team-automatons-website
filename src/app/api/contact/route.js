
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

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

        // WARNING: using placeholder credentials. 
        // User must provide real credentials via environment variables for this to work in production.
        // For now we will just log success or error based on the attempt.

        // Create a transporter
        // Note: For Gmail, you often need an App Password if 2FA is on.
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: 'automatons.robotics@gmail.com', // Using the email provided by user
                pass: process.env.EMAIL_PASSWORD || 'your-app-password-here' // Placeholder
            }
        });

        const mailOptions = {
            from: email,
            to: 'automatons.robotics@gmail.com',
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

        // To prevent actual failures during demo if no password is set, we might mock success if password is default
        if (!process.env.EMAIL_PASSWORD) {
            console.log('Mock Email Sending (No Password Set):', mailOptions);
            return NextResponse.json({ message: 'Message sent successfully (Mock)' }, { status: 200 });
        }

        await transporter.sendMail(mailOptions);

        return NextResponse.json({ message: 'Message sent successfully' }, { status: 200 });
    } catch (error) {
        console.error('Email send error:', error);
        return NextResponse.json({ message: 'Failed to send message', error: error.message }, { status: 500 });
    }
}
