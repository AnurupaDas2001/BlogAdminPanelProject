const mongoose = require("mongoose");

const aboutAdvantageSchema = new mongoose.Schema({
    advantageImage: {
        type: String
    },
    advantageTitle: {
        type: String, 
        required: true
    },
    advantageSubtitle: {
        type: String
    }
}, {
    timestamps: true
});

const AboutAdvantageModel = mongoose.model("aboutAdvantage", aboutAdvantageSchema);
module.exports = AboutAdvantageModel;