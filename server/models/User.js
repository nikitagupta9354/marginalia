import mongoose from 'mongoose';

export const LOCALES = ['en', 'hi', 'fr'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    locale: { type: String, enum: LOCALES, default: 'en' },
    theme: { type: String, enum: ['light', 'dark'] },
    // Today's "return": which entry resurfaced, and for which local day.
    returnDay: { type: String },
    returnEntry: { type: mongoose.Schema.Types.ObjectId, ref: 'Entry' },
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function toPublic() {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    locale: this.locale,
    theme: this.theme,
    createdAt: this.createdAt,
  };
};

export default mongoose.models.User || mongoose.model('User', userSchema);
