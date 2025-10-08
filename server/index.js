// Import required packages
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

// Create an Express application
const app = express();
const PORT = 5000;

// --- Middleware ---
app.use(cors()); // Enable Cross-Origin Resource Sharing
app.use(express.json()); // Parse JSON bodies

// Create 'uploads' and 'edited' directories if they don't exist
const uploadsDir = path.join(__dirname, 'uploads');
const editedDir = path.join(__dirname, 'edited');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
if (!fs.existsSync(editedDir)) fs.mkdirSync(editedDir);

// Serve static files from the 'edited' directory
app.use('/images', express.static(editedDir));

// --- Multer Setup for File Uploads ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); // Store uploaded files in the 'uploads' directory
  },
  filename: (req, file, cb) => {
    // Use a unique filename to prevent overwrites
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage: storage });

// --- API Endpoints ---

// 1. Handle initial image upload
app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).send('No file uploaded.');
  }
  // Send back information about the uploaded file
  res.json({
    message: 'File uploaded successfully',
    filePath: req.file.path, // Path on the server
    fileName: req.file.filename,
  });
});

// 2. Handle image editing (Example: Grayscale)
app.post('/api/edit/grayscale', async (req, res) => {
  const { fileName } = req.body;
  if (!fileName) {
    return res.status(400).send('File name is required.');
  }

  const inputPath = path.join(uploadsDir, fileName);
  const outputFileName = `edited-${fileName}`;
  const outputPath = path.join(editedDir, outputFileName);

  try {
    // Use sharp to process the image
    await sharp(inputPath).grayscale().toFile(outputPath);

    // Respond with the URL to the newly edited image
    res.json({
      message: 'Image converted to grayscale',
      // The URL the frontend will use to display the image
      imageUrl: `http://localhost:${PORT}/images/${outputFileName}`,
    });
  } catch (error) {
    console.error('Error processing image:', error);
    res.status(500).send('Error processing image.');
  }
});

// --- Start the Server ---
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});