import mongoose from 'mongoose';

export const KINDS = ['quote', 'idea', 'word'];
export const ENTRY_LANGS = ['en', 'hi', 'fr'];

const marginSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true, maxlength: 500 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const entrySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: KINDS, default: 'quote' },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    source: { type: String, trim: true, maxlength: 120, default: '' },
    lang: { type: String, enum: ENTRY_LANGS, default: 'en' },
    tags: { type: [String], default: [] },
    favorite: { type: Boolean, default: false },
    margins: { type: [marginSchema], default: [] },
    lastReturnedAt: { type: Date },
  },
  { timestamps: true }
);

entrySchema.index({ user: 1, createdAt: -1 });
entrySchema.index({ user: 1, tags: 1 });

export default mongoose.models.Entry || mongoose.model('Entry', entrySchema);
