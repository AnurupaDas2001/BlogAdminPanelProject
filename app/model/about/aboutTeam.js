const mongoose = require("mongoose");

const aboutTeamSchema = new mongoose.Schema({
    teamTitle: {
        type: String,
        required: true
    },
    teamSubtitle: {
        type: String
    },
    teamImage: {
        type: String
    }
}, {
    timestamps: true
});

const AboutTeamModel = mongoose.model("aboutTeam", aboutTeamSchema);
module.exports = AboutTeamModel;