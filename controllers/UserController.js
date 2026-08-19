const UserModel = require("../models/user");
const cloudinary = require("../utils/cloudinary");
const streamifier = require("streamifier");

module.exports.uploadDp = async (req, res) => {
  try {
    if (!req.file) {
      return res.json({ success: false, message: "No file uploaded" });
    }

    // buffer → cloudinary
    const uploadFromBuffer = () => {
      return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "wechat_dp" },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          },
        );

        streamifier.createReadStream(req.file.buffer).pipe(stream);
      });
    };

    const result = await uploadFromBuffer();

    // DB me avatar save
    const user = await UserModel.findByIdAndUpdate(
      req.user.userid,
      { avatar: result.secure_url },
      { new: true },
    ).select("-passwordHash");

    res.json({
      success: true,
      message: "DP uploaded successfully",
      avatar: user.avatar,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "DP upload failed" });
  }
};

module.exports.getdetails = async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await UserModel.findById(userId).select(
      "name email avatar lastSeen",
    ); // ✅ lastSeen add kiya

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    res.json({ success: true, user });
  } catch (err) {
    console.error("Get Details Error:", err);
    res.status(500).json({ success: false, message: "Error fetching user" });
  }
};

module.exports.getUsers = async (req, res) => {
  try {
    const users = await UserModel.find(
      { _id: { $ne: req.user.userid } }, // ❌ khud ko hata diya
      "name avatar",
    );

    res.json({
      success: true,
      users,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};

module.exports.showDp = async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.userid).select(
      "name email avatar",
    );

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    res.json({ success: true, user });
  } catch (error) {
    console.error("Show DP Error:", error);
    res.status(500).json({ message: "Error fetching profile" });
  }
};

module.exports.lastSeens = async (req, res) => {
  const user = await UserModel.findById(req.params.id).select("lastSeen");
  res.json({ lastSeen: user?.lastSeen });
};
