const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  from: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },

  to: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },

  text: { 
    type: String, 
    default: "" 
  },
   image: String, 

  time: { 
    type: Date, 
    default: Date.now 
  },
  seen: { type: Boolean, default: false }, 

  status: { 
    type: String, 
    enum: ["sent", "delivered", "read"], 
    default: "sent" 
  },
  edited: {
  type: Boolean,
  default: false
},
deletedFor: [
  {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
],

replyTo: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Message",
  default: null,
},

  
}, { timestamps: true });

MessageSchema.index({ from: 1, to: 1, createdAt: 1 });

module.exports = mongoose.model("Message", MessageSchema);
