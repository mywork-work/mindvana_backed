import catchAsync from "../../../shared/catchAsync.js";
import sendResponse from "../../../shared/sendResponse.js";
import httpStatus from "http-status";
import ApiError from "../../../errors/ApiErrors.js";
import {
  createUser,
  deleteMyProfile as deleteProfileService, 
  loginUser,
  getAllUsersService,
  getProfileByIdService,
  updateMyProfile as updateProfileService,
  updateUserStatusService,
  createComplaint,
  updateComplaintStatus,
  changePasswordService,
  wipeAccountCredentials,
  resetPassword,
  requestPasswordReset,
} from "./userServices.js";

export const register = catchAsync(async (req, res) => {
  const userData = { ...req.body };
  

  // ✅ NORMALIZE EMPTY STRINGS (multipart fix)
  const clean = (v) => (v === "" ? undefined : v);

  Object.keys(userData).forEach((key) => {
    userData[key] = clean(userData[key]);
  });

  // ✅ REQUIRED FIELD VALIDATION
  if (!userData.email) {
    return res.status(400).json({ message: "Email is required" });
  }

  if (!userData.password) {
    return res.status(400).json({ message: "Password is required" });
  }

  if (!userData.role) {
    return res.status(400).json({ message: "Role is required" });
  }

  if (!userData.fullName) {
    return res.status(400).json({ message: "Name is required" });
  }

  // ✅ PASSWORD RULE
  if (userData.password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }

  // ✅ ROLE VALIDATION
  const allowedRoles = ["STUDENT", "MENTOR", "ADMIN","EDUCATOR"];
  userData.role = userData.role.toUpperCase();

  if (!allowedRoles.includes(userData.role)) {
    return res.status(400).json({ message: "Invalid role" });
  }

  // ✅ MULTIPART ARRAY NORMALIZATION
  const normalizeArray = (v) =>
    !v ? [] : Array.isArray(v) ? v : [v];

  userData.skills = normalizeArray(userData.skills);
  userData.availability = normalizeArray(userData.availability);

  // ✅ FILE UPLOAD
  if (req.file) {
    userData.profileImage = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
  }

  const user = await createUser(userData);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "User registered successfully",
    data: user,
  });
});


//login controller
export const login = catchAsync(async (req, res) => {
  const { email, password, fcmToken } = req.body;

  if (!email || !password) {
    return sendResponse(res, {
      statusCode: httpStatus.BAD_REQUEST,
      success: false,
      message: "Email and password are required",
    });
  }

  const result = await loginUser({ email, password, fcmToken });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "User logged in successfully",
    data: result,
  });
});


export const getAllUsers = catchAsync(async (req, res) => {
  const { page, limit } = req.query;

  const result = await getAllUsersService({
    page: Number(page),
    limit: Number(limit),
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Users fetched successfully ",
    data: result,
  });
});

export const updateMyProfile = catchAsync(async (req, res) => {

  const result = await updateProfileService(req.user.id, req.body);

  sendResponse(res, {

    statusCode: httpStatus.OK,

    success: true,

    message: "User profile updated successfully",

    data: result,

  });

});



export const updateProfileImage = catchAsync(async (req, res) => {

  if (!req.file) {

    throw new ApiError(httpStatus.BAD_REQUEST, "No file uploaded.");

  }



  // Construct the URL of the uploaded file

  const imageUrl = `${req.protocol}://${req.get("host")}/uploads/${

    req.file.filename

  }`;



  const result = await updateProfileService(req.user.id, {

    profileImage: imageUrl,

  });



  sendResponse(res, {

    statusCode: httpStatus.OK,

    success: true,

    message: "Profile image updated successfully",

    data: result,

  });

});



export const deleteMyProfile = catchAsync(async (req, res) => {

  const result = await deleteProfileService(req.user.id);

  sendResponse(res, {

    statusCode: httpStatus.OK,

    success: true,

    message: "User profile deleted successfully",

    data: result,

  });

});


export const getProfileById = catchAsync(async (req, res) => {
  const { id } = req.params;

  const result = await getProfileByIdService(id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "User profile fetched successfully",
    data: result,
  });
});


export const updateUserStatus = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { Status} = req.body;

  const result = await updateUserStatusService(id, Status);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: `User ${Status ? 'activated' : 'deactivated'} successfully`,
    data: result,
  });
});




export const create = async (req, res) => {
  try {
    const { text } = req.body;
    
    // Check if a file exists, then build the full URL
    let attachmentUrl = null;
    if (req.file) {
      // req.file.filename is just the name (e.g., "123-image.jpg")
      attachmentUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
    }

    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    // Pass the full URL to the service
    const complaint = await createComplaint(req.user.id, text, attachmentUrl);

    res.status(201).json({
      success: true,
      message: "Complaint submitted successfully",
      data: complaint
    });
  } catch (error) {
    console.error("PRISMA ERROR:", error); // Check your terminal for this!
    res.status(500).json({ success: false, message: error.message });
  }
};




export const updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, comment } = req.body;

    // Pass as an OBJECT { id, status, comment }
    const updated = await updateComplaintStatus({ id, status, comment });
    
    res.status(200).json({
      success: true,
      data: updated
    });
  } catch (error) {
    console.error("Update Error:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};


//
export class AuthController {
  static changePassword = async (req, res) => {
    try {
      const userId = req.user?.id;
      const { oldPassword, newPassword } = req.body;

      if (!oldPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          message: "Both old and new passwords are required",
        });
      }

      await changePasswordService(userId, oldPassword, newPassword);

      return res.status(200).json({
        success: true,
        message: "Password updated successfully",
      });

    } catch (error) {
      const statusCode = error.message.includes("incorrect") ? 401 : 500;
      return res.status(statusCode).json({
        success: false,
        message: error.message,
      });
    }
  };
}

// delete 
export class AuthControllers {
  static deleteAccountCredentials = async (req, res) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      await wipeAccountCredentials(userId);

      return res.status(200).json({
        success: true,
        message: "Your login credentials have been removed. You have been logged out.",
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Error removing account credentials",
        error: error.message,
      });
    }
  };
}

//
export class ForgotPasswordController {
  // STEP 1: Send OTP
 static forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    await requestPasswordReset(email);

    return res.status(200).json({
      success: true,
      message: "OTP has been sent to your email address."
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

  // STEP 2: Reset using OTP
  static verifyAndReset = async (req, res) => {
    try {
      const { email, otp, newPassword } = req.body;
      await resetPassword(email, otp, newPassword);

      return res.status(200).json({
        success: true,
        message: "Password reset successful. You can now log in."
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
  };
}