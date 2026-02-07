const mongoose = require("mongoose");

const aboutInfoSchema = new mongoose.Schema({
    infoTitle: {
        type: String,
        required: true
    },
    infoSubtitle: {
        type: String
    },
    infoContent: {
        type: String
    },
    infoSecondContent: {
        type: String
    },
    infoImage: {
        type: String
    }
}, { timestamps: true });

const AboutInfoModel = mongoose.model("aboutInfo", aboutInfoSchema);
module.exports = AboutInfoModel;