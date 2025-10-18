import { db } from '../utils/database';
import { logger } from '../utils/logger';
import fs from 'fs';
import path from 'path';

interface TemplateData {
  name: string;
  subject: string;
  html_content: string;
  text_content?: string;
  variables?: Record<string, any>;
}

const loadTemplateFile = (templateName: string): string => {
  const templatePath = path.join(__dirname, '../../templates', `${templateName}.hbs`);
  try {
    return fs.readFileSync(templatePath, 'utf8');
  } catch (error) {
    logger.error(`Failed to load template file: ${templateName}`, { error });
    throw new Error(`Template file not found: ${templateName}`);
  }
};

const defaultTemplates: TemplateData[] = [
  {
    name: 'welcome',
    subject: 'Welcome to CryptoAnalyze! 🚀',
    html_content: loadTemplateFile('welcome'),
    text_content: `Welcome to CryptoAnalyze!

Hello {{firstName}} {{lastName}}!

Welcome to CryptoAnalyze, your comprehensive cryptocurrency analysis platform. We're excited to have you on board!

With CryptoAnalyze, you can:
- 📊 Analyze cryptocurrency trends and patterns
- 📈 Track your portfolio performance
- 🔔 Get real-time market alerts
- 📱 Access your data anywhere, anytime

To get started, please verify your email address by clicking the link below:
{{verificationUrl}}

If you have any questions or need assistance, don't hesitate to reach out to our support team.

Best regards,
The CryptoAnalyze Team

This email was sent to {{email}}. If you didn't create an account, please ignore this email.
© 2024 CryptoAnalyze. All rights reserved.`,
    variables: {
      firstName: 'string',
      lastName: 'string',
      email: 'string',
      verificationUrl: 'string'
    }
  },
  {
    name: 'verify-email',
    subject: 'Verify Your Email Address 📧',
    html_content: loadTemplateFile('verify-email'),
    text_content: `Verify Your Email Address

Hello {{firstName}} {{lastName}}!

Thank you for signing up with CryptoAnalyze. To complete your registration and start using our platform, please verify your email address.

Click the link below to verify your email:
{{verificationUrl}}

Important: This verification link will expire in 24 hours for security reasons.

If the link above doesn't work, you can copy and paste the following link into your browser:
{{verificationUrl}}

Once verified, you'll have full access to:
- 📊 Advanced cryptocurrency analysis tools
- 📈 Portfolio tracking and management
- 🔔 Real-time market alerts
- 📱 Mobile app access

If you didn't create an account with CryptoAnalyze, please ignore this email.

Best regards,
The CryptoAnalyze Team

This email was sent to {{email}}. If you didn't create an account, please ignore this email.
© 2024 CryptoAnalyze. All rights reserved.`,
    variables: {
      firstName: 'string',
      lastName: 'string',
      email: 'string',
      verificationUrl: 'string'
    }
  },
  {
    name: 'reset-password',
    subject: 'Reset Your Password 🔐',
    html_content: loadTemplateFile('reset-password'),
    text_content: `Reset Your Password

Password Reset Request

We received a request to reset your password for your CryptoAnalyze account ({{email}}).

Click the link below to reset your password:
{{resetUrl}}

Security Notice: This password reset link will expire in 1 hour for your security.

If the link above doesn't work, you can copy and paste the following link into your browser:
{{resetUrl}}

Security Tips:
- Use a strong, unique password
- Never share your password with anyone
- Enable two-factor authentication if available
- Log out from shared devices

If you didn't request this password reset:
- Please ignore this email
- Your password will remain unchanged
- Consider changing your password if you're concerned about account security

For security reasons, this link can only be used once. If you need to reset your password again, please request a new reset link.

Best regards,
The CryptoAnalyze Security Team

This email was sent to {{email}}. If you didn't request a password reset, please ignore this email.
© 2024 CryptoAnalyze. All rights reserved.`,
    variables: {
      email: 'string',
      resetUrl: 'string',
      resetToken: 'string'
    }
  }
];

const seedTemplates = async (): Promise<void> => {
  try {
    logger.info('Starting template seeding process...');

    // Check if templates already exist
    const existingTemplates = await db.query('SELECT name FROM email_templates');
    const existingNames = existingTemplates.rows.map(row => row.name);

    let seededCount = 0;
    let skippedCount = 0;

    for (const template of defaultTemplates) {
      if (existingNames.includes(template.name)) {
        logger.info(`Template '${template.name}' already exists, skipping...`);
        skippedCount++;
        continue;
      }

      const query = `
        INSERT INTO email_templates (name, subject, html_content, text_content, variables)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, name
      `;

      const result = await db.query(query, [
        template.name,
        template.subject,
        template.html_content,
        template.text_content,
        template.variables ? JSON.stringify(template.variables) : null
      ]);

      logger.info(`Template '${template.name}' seeded successfully`, {
        templateId: result.rows[0].id,
        name: result.rows[0].name
      });

      seededCount++;
    }

    logger.info('Template seeding completed', {
      seeded: seededCount,
      skipped: skippedCount,
      total: defaultTemplates.length
    });

  } catch (error: any) {
    logger.error('Template seeding failed', { error: error.message });
    throw error;
  }
};

const main = async (): Promise<void> => {
  try {
    await seedTemplates();
    logger.info('Template seeding process completed successfully');
    process.exit(0);
  } catch (error: any) {
    logger.error('Template seeding process failed', { error: error.message });
    process.exit(1);
  }
};

// Run if called directly
if (require.main === module) {
  main();
}

export { seedTemplates };
