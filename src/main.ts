import ExifReader from 'exifreader';

// --- DOM Element Selection ---
const fileInput = document.getElementById('file-input') as HTMLInputElement;
const mainImage = document.getElementById('main-image') as HTMLImageElement;
const imageFilename = document.getElementById('image-filename') as HTMLParagraphElement;
const imageDatetime = document.getElementById('image-datetime') as HTMLParagraphElement;
const prevBtn = document.getElementById('prev-btn') as HTMLButtonElement;
const nextBtn = document.getElementById('next-btn') as HTMLButtonElement;
const thumbnailContainer = document.getElementById('thumbnail-container') as HTMLDivElement;
const mainContent = document.getElementById('main-content') as HTMLElement;
const startSlideshowBtn = document.getElementById('start-slideshow-btn') as HTMLButtonElement;
const stopSlideshowBtn = document.getElementById('stop-slideshow-btn') as HTMLButtonElement;
const slideshowIntervalInput = document.getElementById('slideshow-interval-input') as HTMLInputElement;

// --- State Management ---
let imageFiles: File[] = [];
let currentIndex = -1;
let slideshowIntervalId: number | null = null;

// --- Functions ---

/**
 * Displays the selected image, its metadata, and updates UI controls.
 * @param index The index of the image to display in the imageFiles array.
 */
async function displayImage(index: number) {
  if (index < 0 || index >= imageFiles.length) {
    return;
  }

  currentIndex = index;

  // --- Main Image Display ---
  const file = imageFiles[index];
  const objectURL = URL.createObjectURL(file);
  mainImage.src = objectURL;
  mainImage.style.display = 'block';
  mainImage.onload = () => {
    URL.revokeObjectURL(objectURL); // Revoke old URL after new image is loaded
  };

  // --- Update Image Info ---
  imageFilename.textContent = file.name;
  try {
    const tags = await ExifReader.load(file);
    const dateTime = tags['DateTimeOriginal']?.description;
    imageDatetime.textContent = dateTime ? `撮影日時: ${dateTime}` : `最終更新: ${new Date(file.lastModified).toLocaleString()}`;
  } catch (error) {
    console.error('Error reading EXIF data:', error);
    imageDatetime.textContent = `最終更新: ${new Date(file.lastModified).toLocaleString()}`;
  }

  // --- Update UI State ---
  updateThumbnailActiveState();
  updateNavigationButtons();
  preloadImages();
}

/**
 * Preloads the next and previous images for a smoother user experience.
 */
function preloadImages() {
  // Preload next image
  if (currentIndex + 1 < imageFiles.length) {
    const nextFile = imageFiles[currentIndex + 1];
    const img = new Image();
    img.src = URL.createObjectURL(nextFile);
  }
  // Preload previous image
  if (currentIndex - 1 >= 0) {
    const prevFile = imageFiles[currentIndex - 1];
    const img = new Image();
    img.src = URL.createObjectURL(prevFile);
  }
}

/**
 * Updates the active state of thumbnails.
 */
function updateThumbnailActiveState() {
  document.querySelectorAll('.thumbnail-container img').forEach((img, i) => {
    img.classList.toggle('active', i === currentIndex);
    if (i === currentIndex) {
      img.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  });
}

/**
 * Enables or disables the navigation buttons based on the current index.
 */
function updateNavigationButtons() {
  const hasImages = imageFiles.length > 0;
  prevBtn.disabled = !hasImages || currentIndex <= 0;
  nextBtn.disabled = !hasImages || currentIndex >= imageFiles.length - 1;
  startSlideshowBtn.disabled = !hasImages || slideshowIntervalId !== null;
  stopSlideshowBtn.disabled = !hasImages || slideshowIntervalId === null;
}

/**
 * Handles the file input change event.
 */
function handleFileSelection() {
  stopSlideshow();
  if (fileInput.files) {
    imageFiles = Array.from(fileInput.files).filter(file => file.type.startsWith('image/'));
    thumbnailContainer.innerHTML = ''; // Clear previous thumbnails

    if (imageFiles.length > 0) {
      mainContent.style.display = 'flex';
      createThumbnails();
      displayImage(0);
    } else {
      mainImage.style.display = 'none';
      imageFilename.textContent = '';
      imageDatetime.textContent = '';
      updateNavigationButtons();
    }
  }
}

/**
 * Creates and appends thumbnails to the thumbnail container.
 */
function createThumbnails() {
  imageFiles.forEach((file, index) => {
    const thumb = document.createElement('img');
    thumb.src = URL.createObjectURL(file);
    thumb.dataset.index = index.toString();
    thumb.onclick = () => {
      stopSlideshow();
      displayImage(index);
    };
    thumbnailContainer.appendChild(thumb);
  });
}

/**
 * Starts the automatic slideshow.
 */
function startSlideshow() {
  if (slideshowIntervalId !== null || imageFiles.length < 2) {
    return;
  }

  const delay = parseInt(slideshowIntervalInput.value, 10) * 1000;
  if (isNaN(delay) || delay <= 0) {
    alert('有効な間隔を秒単位で入力してください。');
    return;
  }

  slideshowIntervalId = window.setInterval(() => {
    const nextIndex = (currentIndex + 1) % imageFiles.length;
    displayImage(nextIndex);
  }, delay);

  updateNavigationButtons();
}

/**
 * Stops the automatic slideshow.
 */
function stopSlideshow() {
  if (slideshowIntervalId !== null) {
    clearInterval(slideshowIntervalId);
    slideshowIntervalId = null;
    updateNavigationButtons();
  }
}

// --- Event Listeners ---
fileInput.addEventListener('change', handleFileSelection);

prevBtn.addEventListener('click', () => {
  stopSlideshow();
  displayImage(currentIndex - 1);
});

nextBtn.addEventListener('click', () => {
  stopSlideshow();
  displayImage(currentIndex + 1);
});

startSlideshowBtn.addEventListener('click', startSlideshow);
stopSlideshowBtn.addEventListener('click', stopSlideshow);

// --- Initial State ---
mainContent.style.display = 'none';
updateNavigationButtons();
