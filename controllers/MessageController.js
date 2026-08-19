const cloudinary = require("../utils/cloudinary");
const streamifier = require("streamifier");
const MessageModel = require("../models/Message");

// ================= SEND TEXT MESSAGE =================

module.exports.sendMessage = async (req, res) => {
  try {
    const { to, text, replyTo } = req.body;

    console.log("📝 Text message:", {
      from: req.user.userid,
      to,
      text,
    });

    if (!to || !text) {
      return res.json({
        success: false,
        message: "to & text required",
      });
    }

    // SAVE TO DB
    const message = await MessageModel.create({
      from: req.user.userid,
      to,
      text,
      replyTo,
    });

    let replyMessageData = null;

    if (replyTo) {
      const replyMessage = await MessageModel.findById(replyTo);

      if (replyMessage) {
        replyMessageData = { _id: replyMessage._id, text: replyMessage.text };
      }
    }

    // REALTIME SOCKET
    req.io.to(to).emit("newMessage", {
      _id: message._id,
      from: req.user.userid,
      to,
      replyTo: replyMessageData,
      text,
      image: null,
      createdAt: message.createdAt,
      seen: false,
    });

    console.log("✅ Text sent via socket");

    res.json({
      success: true,
      message: "Message sent",
      data: message,
    });
  } catch (err) {
    console.error("❌ Send message error:", err);

    res.status(500).json({
      success: false,
      message: "Message failed",
    });
  }
};

// ================= GET MESSAGES =================

// module.exports.getMessages = async (req, res) => {

//   try {

//     const otherUserId = req.params.userId;
//     const myId = req.user.userid;

//     const messages = await MessageModel.find({
//       $or: [
//         { from: myId, to: otherUserId },
//         { from: otherUserId, to: myId },
//       ],
//     })
// .populate("replyTo")
// .sort({ createdAt: 1 });

//     res.json({
//       success: true,
//       messages,
//     });

//   } catch (err) {

//     console.error("❌ Get messages error:", err);

//     res.status(500).json({
//       success: false,
//       message: "Failed to fetch messages",
//     });

//   }

// };

module.exports.getMessages = async (req, res) => {
  try {
    const otherUserId = req.params.userId;
    const myId = req.user.userid;

    const messages = await MessageModel.find({
      $or: [
        { from: myId, to: otherUserId },
        { from: otherUserId, to: myId },
      ],
    })
      .populate("replyTo")
      .sort({ createdAt: 1 });

    // 🔥 FIX: jo messages maine "delete for me" kiye hai, wo mujhe wapas mat bhejo
    const visibleMessages = messages.filter(
      (m) => !m.deletedFor?.some((id) => id.toString() === myId),
    );

    res.json({
      success: true,
      messages: visibleMessages,
    });
  } catch (err) {
    console.error("❌ Get messages error:", err);

    res.status(500).json({
      success: false,
      message: "Failed to fetch messages",
    });
  }
};

// ================= SEND IMAGE MESSAGE =================

module.exports.sendImageMessage = async (req, res) => {
  console.log("🖼️ Image upload started...");

  try {
    if (!req.file) {
      console.log("❌ No file in request");

      return res.status(400).json({
        success: false,
        message: "No file provided",
      });
    }

    console.log("📁 File received:", {
      name: req.file.originalname,
      type: req.file.mimetype,
      size: req.file.size,
    });

    // CLOUDINARY UPLOAD
    const uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder: "chat_images" },
        (error, result) => {
          if (error) {
            console.error("❌ Cloudinary error:", error);
            reject(error);
          } else {
            console.log("☁️ Cloudinary success:", result.secure_url);

            resolve(result);
          }
        },
      );

      streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
    });

    // SAVE TO DB
    const message = await MessageModel.create({
      from: req.user.userid,
      to: req.body.to,
      image: uploadResult.secure_url,
    });

    console.log("💾 Saved to DB:", message._id);

    // REALTIME SOCKET
    req.io.to(req.body.to).emit("newMessage", {
      _id: message._id,
      from: req.user.userid,
      to: req.body.to,
      text: "",
      image: uploadResult.secure_url,
      createdAt: message.createdAt,
      seen: false,
    });

    console.log(`📤 Socket emitted to: ${req.body.to}`);

    res.json({
      success: true,
      image: uploadResult.secure_url,
      messageId: message._id,
    });
  } catch (err) {
    console.error("❌ Image upload error:", err);

    res.status(500).json({
      success: false,
      message: "Image upload failed",
      error: err.message,
    });
  }
};

// ================= SEEN =================

module.exports.seens = async (req, res) => {
  const myId = req.user.userid;
  const otherId = req.params.userId;

  const result = await MessageModel.updateMany(
    {
      from: otherId,
      to: myId,
      seen: false,
    },
    {
      $set: {
        seen: true,
      },
    },
  );

  if (result.modifiedCount > 0) {
    req.io.to(otherId).emit("messagesSeen", {
      by: myId,
    });
  }

  res.json({
    success: true,
  });
};

// ================= EDIT MESSAGE =================

module.exports.editMessage = async (req, res) => {
  try {
    const message = await MessageModel.findById(req.params.id);

    if (!message) {
      return res.json({
        success: false,
        message: "Message not found",
      });
    }

    // ONLY SENDER CAN EDIT
    if (message.from.toString() !== req.user.userid) {
      return res.json({
        success: false,
        message: "Not allowed",
      });
    }

    message.text = req.body.text;
    message.edited = true;

    await message.save();

    // REALTIME SOCKET
    req.io.to(message.to.toString()).emit("messageEdited", {
      messageId: message._id.toString(),
      text: message.text,
      edited: true,
    });

    console.log("✅ MESSAGE EDITED");

    res.json({
      success: true,
      message: "Message updated",
      data: message,
    });
  } catch (err) {
    console.log(err);

    res.status(500).json({
      success: false,
      message: "Edit failed",
    });
  }
};

// ================= DELETE MESSAGE =================

module.exports.deleteMessage = async (req, res) => {
  try {
    const message = await MessageModel.findById(req.params.id);

    if (!message) {
      return res.json({
        success: false,
        message: "Message not found",
      });
    }

    const myId = req.user.userid;
    const isSender = message.from.toString() === myId;
    const isReceiver = message.to.toString() === myId;

    if (!isSender && !isReceiver) {
      return res.json({
        success: false,
        message: "Not allowed",
      });
    }

    const forEveryone = isSender && req.query.forEveryone === "true";

    if (forEveryone) {
      // ===== DELETE FOR EVERYONE =====
      const otherUserId = message.to.toString();

      await MessageModel.findByIdAndDelete(req.params.id);

      req.io.to(otherUserId).emit("messageDeleted", {
        messageId: req.params.id.toString(),
      });

      console.log("✅ MESSAGE DELETED FOR EVERYONE");
    } else {
      // ===== DELETE FOR ME ONLY =====
      if (!message.deletedFor) message.deletedFor = [];

      const alreadyDeleted = message.deletedFor.some(
        (id) => id.toString() === myId,
      );

      if (!alreadyDeleted) {
        message.deletedFor.push(myId);
        await message.save();
      }

      console.log("✅ MESSAGE DELETED FOR ME ONLY");
    }

    res.json({
      success: true,
      message: "Message deleted",
      forEveryone,
    });
  } catch (err) {
    console.log(err);

    res.status(500).json({
      success: false,
      message: "Delete failed",
    });
  }
};
