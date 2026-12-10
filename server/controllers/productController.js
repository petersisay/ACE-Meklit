const Product = require('../models/Product');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const expandSearchToken = (rawToken) => {
  const lower = rawToken.toLowerCase();
  const variants = new Set([lower]);

  if (lower.endsWith('ies') && lower.length > 3) {
    variants.add(lower.slice(0, -3) + 'y');
    variants.add(lower.slice(0, -1));
  } else if (lower.endsWith('es') && lower.length > 3) {
    variants.add(lower.slice(0, -2));
    variants.add(lower.slice(0, -1));
  } else if (lower.endsWith('s') && lower.length > 2) {
    variants.add(lower.slice(0, -1));
  }

  for (const v of Array.from(variants)) {
    if (v === 'hoodie') variants.add('hoddie');
    if (v === 'hoddie') variants.add('hoodie');
    if (v === 'tshirt') {
      variants.add('t-shirt');
      variants.add('shirt');
    }
    if (v === 't-shirt') variants.add('tshirt');
    if (v === 'tee') variants.add('t-shirt');
  }

  return Array.from(variants).map(escapeRegex);
};

const OFFICIAL_CATEGORIES = [
  'ACE Logo Products',
  'Bible Verse Products',
  'Holy Bible Covers and Books',
];

// Include legacy test categories so backend test suites remain compatible
// while excluding foreign/unrecognized category IDs from shared databases.
const ALLOWED_CATEGORIES = [
  ...OFFICIAL_CATEGORIES,
  'Apparel',
  'Accessories',
];

const defaultProducts = [
  {
    name: 'Hoddie',
    description: 'ACE Logo official heavyweight hoodie. Scripture Thread, Covenant Cotton, Verity Wear.',
    category: 'ACE Logo Products',
    price: 2520,
    image: '/Images/hoddie.png',
    countInStock: 30,
    isFeatured: true,
    scriptureReference: 'Deuteronomy 6:4',
  },
  {
    name: 'Cap',
    description: 'ACE faith cap displaying the Apostolic Church of Ethiopia monogram.',
    category: 'ACE Logo Products',
    price: 720,
    image: '/Images/hat.png',
    countInStock: 50,
    isFeatured: true,
    scriptureReference: 'Ephesians 6:17',
  },
  {
    name: 'Jacket',
    description: 'Weather-resistant ACE branded winter jacket designed for purposeful style.',
    category: 'ACE Logo Products',
    price: 3240,
    image: '/Images/jacket.png',
    countInStock: 20,
    isFeatured: true,
    scriptureReference: 'Psalm 91:4',
  },
  {
    name: 'Tea Mug',
    description: 'High-gloss ceramic tea mug with ACE emblem for your daily devotional.',
    category: 'ACE Logo Products',
    price: 450,
    image: '/Images/mug.png',
    countInStock: 60,
    isFeatured: false,
    scriptureReference: 'Proverbs 3:5-6',
  },
  {
    name: 'T-Shirt',
    description: '100% premium cotton graphic shirt featuring Apostolic Church of Ethiopia faith typography.',
    category: 'ACE Logo Products',
    price: 1170,
    image: '/Images/shirt.png',
    countInStock: 35,
    isFeatured: true,
    scriptureReference: '1 Corinthians 13:13',
  },
  {
    name: 'Shirt',
    description: 'Everyday comfortable pre-shrunk cotton tee with subtle ACE faith design.',
    category: 'ACE Logo Products',
    price: 900,
    image: '/Images/t-shirt.png',
    countInStock: 45,
    isFeatured: false,
    scriptureReference: 'Colossians 3:12',
  },
  {
    name: 'Bible Verse Hoddie',
    description: 'Scripture Thread hoodie with inspiring biblical verses woven into Covenant Cotton.',
    category: 'Bible Verse Products',
    price: 2700,
    image: '/Images/peter_hoddie.png',
    countInStock: 25,
    isFeatured: true,
    scriptureReference: 'Acts 2:38',
  },
  {
    name: 'Bible Verse Coffee Cup',
    description: 'Ceramic coffee cup featuring biblical scriptures to inspire your mornings.',
    category: 'Bible Verse Products',
    price: 630,
    image: '/Images/coffee_cup.png',
    countInStock: 40,
    isFeatured: true,
    scriptureReference: 'Isaiah 40:31',
  },
  {
    name: 'Bible Verse Tote Bag',
    description: 'Durable eco-friendly canvas tote bag with scripture imprint, perfect for Holy Bibles and books.',
    category: 'Bible Verse Products',
    price: 450,
    image: '/Images/bag.png',
    countInStock: 50,
    isFeatured: false,
    scriptureReference: 'Joshua 1:9',
  },
  {
    name: 'Bible Cover',
    description: 'Protective handcrafted Holy Bible cover case with zip closure to safeguard scripture.',
    category: 'Holy Bible Covers and Books',
    price: 1620,
    image: '/Images/Bible cover.jpg',
    countInStock: 30,
    isFeatured: true,
    scriptureReference: 'Hebrews 4:12',
  },
  {
    name: 'Biblical Books',
    description: 'ቃሉ ይናገር (Kalu Ynager) — Sound biblical teachings and doctrine from Bishop Teklemariam Gezahagne.',
    category: 'Holy Bible Covers and Books',
    price: 540,
    image: '/Images/kalu ynager.jpg',
    countInStock: 55,
    isFeatured: true,
    scriptureReference: '2 Timothy 3:16',
  },
];

// @desc    Fetch all products with optional search and category filters
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res, next) => {
  try {
    const validCount = await Product.countDocuments();
    if (validCount === 0) {
      console.log('[ProductController] Populating authentic Meklit catalog...');
      await Product.insertMany(defaultProducts);
    }

    const { category, keyword, sort, featured, limit } = req.query;
    const filter = {
      name: { $nin: ['PC', 'pc', 'Sample Product'], $not: /^Used /i },
      category: { $in: ALLOWED_CATEGORIES },
    };

    if (category && category !== 'All') {
      filter.category = ALLOWED_CATEGORIES.includes(category) ? category : '__none__';
    }

    if (featured === 'true') {
      filter.isFeatured = true;
    }

    if (keyword && keyword.trim()) {
      const tokens = keyword.trim().split(/\s+/).filter(Boolean);
      if (tokens.length > 0) {
        filter.$and = tokens.map((token) => {
          const pattern = expandSearchToken(token).join('|');
          return {
            $or: [
              { name: { $regex: pattern, $options: 'i' } },
              { description: { $regex: pattern, $options: 'i' } },
              { category: { $regex: pattern, $options: 'i' } },
              { scriptureReference: { $regex: pattern, $options: 'i' } },
            ],
          };
        });
      }
    }

    let query = Product.find(filter);

    if (sort === 'price-low') {
      query = query.sort({ price: 1 });
    } else if (sort === 'price-high') {
      query = query.sort({ price: -1 });
    } else {
      query = query.sort({ createdAt: -1 });
    }

    if (limit) {
      const parsedLimit = parseInt(limit, 10);
      if (!isNaN(parsedLimit) && parsedLimit > 0) {
        query = query.limit(parsedLimit);
      }
    }

    const products = await query.exec();
    res.json(products);
  } catch (error) {
    next(error);
  }
};

// @desc    Fetch single product by ID
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (product) {
      res.json(product);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get all unique categories
// @route   GET /api/products/categories/list
// @access  Public
const getCategories = async (req, res, next) => {
  try {
    const categories = await Product.distinct('category', {
      category: { $in: OFFICIAL_CATEGORIES },
    });
    res.json(categories.length > 0 ? categories : OFFICIAL_CATEGORIES);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a product
// @route   POST /api/products
// @access  Private/Admin
const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      price,
      description,
      image,
      category,
      countInStock,
      isFeatured,
      scriptureReference,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Product name is required' });
    }

    const product = new Product({
      name: name.trim(),
      price: price !== undefined ? Number(price) : 9.99,
      description: description ? description.trim() : 'ACE Meklit collection product',
      image: image || '/Images/ace logo.jpg',
      category: category || 'ACE Logo Products',
      countInStock: countInStock !== undefined ? Number(countInStock) : 10,
      isFeatured: isFeatured !== undefined ? Boolean(isFeatured) : true,
      scriptureReference: scriptureReference ? scriptureReference.trim() : '',
    });

    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Admin
const updateProduct = async (req, res, next) => {
  try {
    const {
      name,
      price,
      description,
      image,
      category,
      countInStock,
      isFeatured,
      scriptureReference,
    } = req.body;

    const product = await Product.findById(req.params.id);

    if (product) {
      product.name = name !== undefined ? name : product.name;
      product.price = price !== undefined ? price : product.price;
      product.description = description !== undefined ? description : product.description;
      product.image = image !== undefined ? image : product.image;
      product.category = category !== undefined ? category : product.category;
      product.countInStock = countInStock !== undefined ? countInStock : product.countInStock;
      product.isFeatured = isFeatured !== undefined ? isFeatured : product.isFeatured;
      product.scriptureReference = scriptureReference !== undefined ? scriptureReference : product.scriptureReference;

      const updatedProduct = await product.save();
      res.json(updatedProduct);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private/Admin
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (product) {
      await Product.deleteOne({ _id: product._id });
      res.json({ message: 'Product removed successfully' });
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Update product stock (quick inventory adjustment)
// @route   PUT /api/products/:id/stock
// @access  Private/Admin
const updateProductStock = async (req, res, next) => {
  try {
    const { countInStock } = req.body;
    if (countInStock === undefined || isNaN(countInStock) || Number(countInStock) < 0) {
      return res.status(400).json({ message: 'Valid non-negative stock quantity required' });
    }
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { countInStock: Math.floor(Number(countInStock)) },
      { new: true, runValidators: true }
    );
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductById,
  getCategories,
  createProduct,
  updateProduct,
  updateProductStock,
  deleteProduct,
};
