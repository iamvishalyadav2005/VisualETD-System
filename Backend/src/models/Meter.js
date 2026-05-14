import mongoose from 'mongoose';

const meterSchema = new mongoose.Schema(
  {
    meterId: {
      type: String,
      required: [true, 'Please provide a meter ID'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    customerName: {
      type: String,
      required: [true, 'Please provide customer name'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Please provide phone number'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    address: {
      type: String,
      required: [true, 'Please provide address'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'Please provide city'],
      trim: true,
    },
    state: {
      type: String,
      required: [true, 'Please provide state'],
      trim: true,
    },
    pincode: {
      type: String,
      required: [true, 'Please provide pincode'],
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [0, 0],
      },
    },
    installationDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'maintenance', 'disconnected'],
      default: 'active',
    },
    meterType: {
      type: String,
      enum: ['single-phase', 'three-phase'],
      default: 'single-phase',
    },
    assignedInspector: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    zone: {
      type: String,
      trim: true,
    },
    lastReadingDate: {
      type: Date,
    },
    lastReadingValue: {
      type: Number,
      default: 0,
    },
    totalScans: {
      type: Number,
      default: 0,
    },
    suspiciousScans: {
      type: Number,
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Create geospatial index for location-based queries
meterSchema.index({ location: '2dsphere' });

// Index for faster searches
meterSchema.index({ meterId: 1 });
meterSchema.index({ city: 1, state: 1 });
meterSchema.index({ status: 1 });

const Meter = mongoose.model('Meter', meterSchema);

export default Meter;