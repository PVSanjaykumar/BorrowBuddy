
const Notification = require("../models/Notification");

const createNotification = async ({
  recipient,
  sender = null,
  request = null,
  type,
  message
}) => {
  try {
    await Notification.create({
      recipient,
      sender,
      request,
      type,
      message
    });
  } catch (error) {
    // Notification failure should not undo the main request action
    console.error("Notification creation failed:", error.message);
  }
};

module.exports = createNotification;
