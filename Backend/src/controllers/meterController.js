import Meter from '../models/Meter.js';

/**
 * @desc    Create new meter
 * @route   POST /api/meters
 * @access  Private (Admin, Operator)
 */
export const createMeter = async (req, res) => {
  try {
    const {
      meterId,
      customerName,
      phone,
      email,
      address,
      city,
      state,
      pincode,
      latitude,
      longitude,
      installationDate,
      status,
      meterType,
      assignedInspector,
      zone,
      notes,
    } = req.body;

    // Check if meter already exists
    const existingMeter = await Meter.findOne({ meterId });
    if (existingMeter) {
      return res.status(400).json({
        success: false,
        message: 'Meter with this ID already exists',
      });
    }

    // Create meter
    const meter = await Meter.create({
      meterId,
      customerName,
      phone,
      email,
      address,
      city,
      state,
      pincode,
      location: {
        type: 'Point',
        coordinates: [longitude || 0, latitude || 0],
      },
      installationDate,
      status,
      meterType,
      assignedInspector,
      zone,
      notes,
    });

    res.status(201).json({
      success: true,
      message: 'Meter created successfully',
      data: meter,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Get all meters with pagination and filters
 * @route   GET /api/meters
 * @access  Private
 */
export const getMeters = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      status,
      city,
      state,
      zone,
      assignedInspector,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    // Build query
    const query = {};

    if (search) {
      query.$or = [
        { meterId: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
      ];
    }

    if (status) query.status = status;
    if (city) query.city = { $regex: city, $options: 'i' };
    if (state) query.state = { $regex: state, $options: 'i' };
    if (zone) query.zone = { $regex: zone, $options: 'i' };
    if (assignedInspector) query.assignedInspector = assignedInspector;

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOptions = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    // Execute query
    const meters = await Meter.find(query)
      .populate('assignedInspector', 'name email phone')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Meter.countDocuments(query);

    res.status(200).json({
      success: true,
      data: meters,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Get single meter by ID
 * @route   GET /api/meters/:id
 * @access  Private
 */
export const getMeter = async (req, res) => {
  try {
    const meter = await Meter.findById(req.params.id).populate(
      'assignedInspector',
      'name email phone'
    );

    if (!meter) {
      return res.status(404).json({
        success: false,
        message: 'Meter not found',
      });
    }

    res.status(200).json({
      success: true,
      data: meter,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Update meter
 * @route   PUT /api/meters/:id
 * @access  Private (Admin, Operator)
 */
export const updateMeter = async (req, res) => {
  try {
    const {
      customerName,
      phone,
      email,
      address,
      city,
      state,
      pincode,
      latitude,
      longitude,
      status,
      meterType,
      assignedInspector,
      zone,
      notes,
    } = req.body;

    let meter = await Meter.findById(req.params.id);

    if (!meter) {
      return res.status(404).json({
        success: false,
        message: 'Meter not found',
      });
    }

    // Update fields
    const updateData = {
      customerName,
      phone,
      email,
      address,
      city,
      state,
      pincode,
      status,
      meterType,
      assignedInspector,
      zone,
      notes,
    };

    // Update location if coordinates provided
    if (latitude && longitude) {
      updateData.location = {
        type: 'Point',
        coordinates: [longitude, latitude],
      };
    }

    meter = await Meter.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: 'Meter updated successfully',
      data: meter,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Delete meter
 * @route   DELETE /api/meters/:id
 * @access  Private (Admin only)
 */
export const deleteMeter = async (req, res) => {
  try {
    const meter = await Meter.findById(req.params.id);

    if (!meter) {
      return res.status(404).json({
        success: false,
        message: 'Meter not found',
      });
    }

    await meter.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Meter deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * @desc    Get meter statistics
 * @route   GET /api/meters/stats/overview
 * @access  Private
 */
export const getMeterStats = async (req, res) => {
  try {
    const totalMeters = await Meter.countDocuments();
    const activeMeters = await Meter.countDocuments({ status: 'active' });
    const inactiveMeters = await Meter.countDocuments({ status: 'inactive' });

    const cityDistribution = await Meter.aggregate([
      {
        $group: {
          _id: '$city',
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
      {
        $limit: 10,
      },
    ]);

    const statusDistribution = await Meter.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalMeters,
        activeMeters,
        inactiveMeters,
        cityDistribution,
        statusDistribution,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};