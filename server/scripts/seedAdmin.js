const path = require('path');
const readline = require('readline');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const { ROLES } = require('../src/constants/roles');

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

const askQuestion = (rl, promptText) =>
  new Promise((resolve) => {
    rl.question(promptText, (answer) => resolve(answer));
  });

const askHiddenPassword = (promptText) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });

    const onData = (char) => {
      const str = char.toString('utf8');
      if (str === '\n' || str === '\r' || str === '\u0004') {
        process.stdin.removeListener('data', onData);
      } else {
        readline.clearLine(process.stdout, 0);
        readline.cursorTo(process.stdout, 0);
        process.stdout.write(promptText + '*'.repeat(rl.line.length));
      }
    };

    process.stdin.on('data', onData);
    rl.question(promptText, (answer) => {
      process.stdin.removeListener('data', onData);
      process.stdout.write('\n');
      rl.close();
      resolve(answer);
    });
  });

const readCredentials = async () => {
  const envName = process.env.ADMIN_NAME;
  const envEmail = process.env.ADMIN_EMAIL;
  const envPassword = process.env.ADMIN_PASSWORD;

  if (envName && envEmail && envPassword) {
    return {
      name: envName,
      email: envEmail,
      password: envPassword,
    };
  }

  if (!process.stdin.isTTY) {
    throw new Error(
      'Missing ADMIN_NAME, ADMIN_EMAIL, or ADMIN_PASSWORD environment variables in non-interactive mode.'
    );
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const name = await askQuestion(rl, 'Admin full name: ');
    const email = await askQuestion(rl, 'Admin email: ');
    rl.close();

    const password = await askHiddenPassword('Admin password (min 8 chars): ');
    return { name, email, password };
  } catch (err) {
    rl.close();
    throw err;
  }
};

const seedAdmin = async () => {
  try {
    const { name, email, password } = await readCredentials();

    const trimmedName = String(name || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!trimmedName) {
      throw new Error('Admin name is required.');
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new Error('Please provide a valid admin email address.');
    }

    if (typeof password !== 'string' || password.length < 8) {
      throw new Error('Admin password must be at least 8 characters long.');
    }

    await connectDB();

    const existingByEmail = await User.findOne({ email: normalizedEmail }).select('role');
    if (existingByEmail) {
      if (existingByEmail.role !== ROLES.ADMIN) {
        throw new Error(
          `Refusing to seed: an account with this email already exists with role ${existingByEmail.role}. Existing users are never silently promoted.`
        );
      }

      console.log('Admin account with this email already exists. No changes made.');
      return;
    }

    const existingAdmin = await User.findOne({ role: ROLES.ADMIN }).select('_id');
    if (existingAdmin) {
      console.log('An admin account already exists. Skipping creation to prevent duplicates.');
      return;
    }

    const adminUser = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      password,
      role: ROLES.ADMIN,
      isActive: true,
    });

    console.log(
      `Initial admin account created successfully (id: ${adminUser._id}, email: ${adminUser.email}).`
    );
  } catch (error) {
    console.error(`Admin seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

seedAdmin();
