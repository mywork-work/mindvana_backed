import { prisma } from "../../../shared/databaseConnection.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import config from "../../../config/index.js";

export const createUser = async (userData) => {
  const {
    email,
    fullName,
    password,
    role,
    school,
    className,
    skills,
    availability,
    bio,
    fcmToken,
    country,
    profileImage,
  } = userData;

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) throw new Error("Email already registered");

  const hashedPassword = await bcrypt.hash(password, 10);

  // Create user
  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      fullName: fullName || null,
      role: role.toUpperCase(),
      school: school || null,
      className: className || null,
      skills: skills || [],
      availability: availability || [],
      bio: bio || null,
      fcmToken: fcmToken || null,
      country: country || null,
      profileImage: profileImage || null,
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      school: true,
      className: true,
      skills: true,
      availability: true,
      bio: true,
      fcmToken: true,
      country: true,
      profileImage: true,
      createdAt: true,
    },
  });

  return user;
};

//login.............................................

export const loginUser = async ({ email, password, fcmToken }) => {
  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error("Invalid email or password");

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) throw new Error("Invalid email or password");

  // Update FCM token on login
  if (fcmToken) {
    user = await prisma.user.update({
      where: { email },
      data: { fcmToken },
    });
  }

  // Create JWT token
  const token = jwt.sign(
    { userId: user.id, role: user.role },
    config.jwt.JWT_SECRET,
    { expiresIn: "7d" }
  );

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      school: user.school,
      className: user.className,
      skills: user.skills,
      availability: user.availability,
      bio: user.bio,
      fcmToken: user.fcmToken,
      country: user.country,
      profileImage: user.profileImage,
    },
    token,
  };
};



export const getAllUsersService = async () => {
  const users = await prisma.user.findMany({
    where: {
      role: {
        not: 'ADMIN',
      },
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      school: true,
      className: true,
      skills: true,
      availability: true,
      bio: true,
      country: true,
      Status:true,
      profileImage: true,
      createdAt: true,
    },
  });

  return users;
};


export const updateMyProfile = async (userId, payload) => {
  const user = await prisma.user.update({
    where: {
      id: userId,
    },
    data: payload,
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      school: true,
      className: true,
      skills: true,
      availability: true,
      bio: true,
      fcmToken: true,
      country: true,
      profileImage: true,
      createdAt: true,
    },
  });
  return user;
};

export const deleteMyProfile = async (userId) => {
  const user = await prisma.user.delete({
    where: {
      id: userId,
    },
    select: {
      id: true,
    },
  });
  return user;
};


export const getProfileByIdService = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      school: true,
      className: true,
      skills: true,
      availability: true,
      bio: true,
      country: true,
      profileImage: true,
      createdAt: true,
    },
  });

  return user;
};


export const updateUserStatusService = async (userId, Status) => {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { Status },
    select: {
      id: true,
      fullName: true,
      email: true,
      Status: true,
    },
  });

  return user;
};

//




export const createComplaint = async (userId, text, attachmentUrl) => {
  return await prisma.complaint.create({
    data: {
      text: text,
      userId: userId,
      attachments: attachmentUrl, // Saving the file path from multer
      status: 'PENDING',
    },
  });
};




// Using an object { id, comment, status } is much safer
// Wrap parameters in { } to use object destructuring
export const updateComplaintStatus = async ({ id, comment, status }) => {
  return await prisma.complaint.update({
    where: { id },
    data: { 
      status: status, 
      comment: comment
    },
  });
};

export const deleteComplaint = async (id) => {
  return await prisma.complaint.delete({
    where: { id },
  });
};


//password passwird


export const changePasswordService = async (userId, oldPassword, newPassword) => {
  // 1. Fetch user from DB
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");

  // 2. Verify current password
  const isMatch = await bcrypt.compare(oldPassword, user.password);
  if (!isMatch) throw new Error("Current password is incorrect");

  // 3. Hash the new password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(newPassword, salt);

  // 4. Update the database
  return await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });
};


//delete account
export const wipeAccountCredentials = async (userId) => {
  return await prisma.user.update({
    where: { id: userId },
    data: {
      email: `deleted_${userId}@system.com`, // We change the email so the original email can be reused if they sign up again
      password: "DELETED_USER_ACCOUNT",      // Set a non-hash string so login attempts always fail
      fcmToken: null,                        // Stop sending notifications
      Status: false,                         // Mark as inactive
      onlineStatus: false
    }
  });
};

//password reset

// --- Part 1: Generate OTP ---
import { sendEmail } from '../../../helpers/sendEmail.js';

export const requestPasswordReset = async (email) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error("No user found with this email");

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiry = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.user.update({
    where: { email },
    data: {
      resetPasswordToken: otp,
      resetPasswordExpire: expiry
    }
  });

  // --- Send the actual email ---
  const message = `Your password reset OTP is: ${otp}. It expires in 10 minutes.`;
  
  try {
    await sendEmail({
      email: user.email,
      subject: 'Password Reset OTP',
      message: message
    });
  } catch (error) {
    // Clear tokens if email fails
    await prisma.user.update({
      where: { email },
      data: { resetPasswordToken: null, resetPasswordExpire: null }
    });
    throw new Error("Email could not be sent");
  }
};

// --- Part 2: Verify OTP and Change Password ---
export const resetPassword = async (email, otp, newPassword) => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || user.resetPasswordToken !== otp) {
    throw new Error("Invalid or expired OTP");
  }

  if (new Date() > user.resetPasswordExpire) {
    throw new Error("OTP has expired");
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(newPassword, salt);

  return await prisma.user.update({
    where: { email },
    data: {
      password: hashedPassword,
      resetPasswordToken: null, // Clear the token
      resetPasswordExpire: null
    }
  });
};