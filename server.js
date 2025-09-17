const express = require('express');
const puppeteer = require('puppeteer');
const cors = require('cors');
const path = require('path');
const session = require('express-session');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const Database = require('./database-supabase');
const EmailService = require('./emailService');
const fs = require('fs');
const handlebars = require('handlebars');

// Menu cache for each dining hall
let menuCache = {
    c4: { data: null, timestamp: null, lastScraped: null },
    appalachian: { data: null, timestamp: null, lastScraped: null },
    hinman: { data: null, timestamp: null, lastScraped: null },
    ciw: { data: null, timestamp: null, lastScraped: null },
    kosher: { data: null, timestamp: null, lastScraped: null }
};

// Dining hall configurations
const diningHalls = {
    c4: {
        name: 'C4 Dining Hall',
        url: 'https://binghamton.sodexomyway.com/en-us/locations/c4-dining-hall',
        icon: '🏢'
    },
    appalachian: {
        name: 'Appalachian Dining Hall',
        url: 'https://binghamton.sodexomyway.com/en-us/locations/appalachian-dining-hall',
        icon: '🏔️'
    },
    hinman: {
        name: 'Hinman Dining Hall',
        url: 'https://binghamton.sodexomyway.com/en-us/locations/hinman-dining-hall',
        icon: '🏠'
    },
    ciw: {
        name: 'CIW Dining Hall',
        url: 'https://binghamton.sodexomyway.com/en-us/locations/ciw-dining-hall',
        icon: '🌲'
    },
    kosher: {
        name: 'Kosher Korner',
        url: 'https://binghamton.sodexomyway.com/en-us/locations/kosher-korner',
        icon: '✡️'
    }
};

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Initialize database and email service
const db = new Database();

// Load email templates
let emailTemplate;
let confirmationTemplate;
try {
  const templateSource = fs.readFileSync(path.join(__dirname, 'email-template.html'), 'utf8');
  emailTemplate = handlebars.compile(templateSource);
  
  const confirmationSource = fs.readFileSync(path.join(__dirname, 'confirmation-email-template.html'), 'utf8');
  confirmationTemplate = handlebars.compile(confirmationSource);
} catch (error) {
  console.error('Error loading email templates:', error);
}

// Function to send daily menu emails
async function sendDailyMenuEmails() {
  try {
    console.log('Starting daily menu email job...');
    
    // Get all active subscriptions
    const subscriptions = await db.getActiveSubscriptions();
    
    if (subscriptions.length === 0) {
      console.log('No active subscriptions found.');
      return;
    }
    
    console.log(`Found ${subscriptions.length} active subscriptions`);
    
    // Group subscriptions by dining hall
    const subscriptionsByHall = {};
    subscriptions.forEach(sub => {
      if (!subscriptionsByHall[sub.dining_hall]) {
        subscriptionsByHall[sub.dining_hall] = [];
      }
      subscriptionsByHall[sub.dining_hall].push(sub);
    });
    
    // Send emails for each dining hall
    for (const [diningHallId, hallSubscriptions] of Object.entries(subscriptionsByHall)) {
      try {
        console.log(`Processing ${hallSubscriptions.length} subscriptions for ${diningHallId}`);
        
        // Get fresh menu data for this dining hall
        const menuData = await scrapeMenu(diningHallId);
        
        if (!menuData || Object.keys(menuData).length === 0) {
          console.log(`No menu data available for ${diningHallId}, skipping...`);
          continue;
        }
        
        const diningHall = diningHalls[diningHallId];
        const currentDate = new Date().toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
        
        // Send email to each subscriber
        for (const subscription of hallSubscriptions) {
          try {
            const unsubscribeUrl = `http://localhost:3000/unsubscribe?token=${subscription.unsubscribe_token}`;
            
            const emailHtml = emailTemplate({
              diningHallName: diningHall.name,
              diningHallIcon: diningHall.icon,
              currentDate: currentDate,
              menuSections: menuData,
              unsubscribeUrl: unsubscribeUrl
            });
            
            await emailService.sendEmail({
              to: subscription.email,
              subject: `Daily Menu - ${diningHall.name} - ${currentDate}`,
              html: emailHtml
            });
            
            console.log(`Email sent to ${subscription.email} for ${diningHall.name}`);
          } catch (emailError) {
            console.error(`Error sending email to ${subscription.email}:`, emailError);
          }
        }
      } catch (hallError) {
        console.error(`Error processing ${diningHallId}:`, hallError);
      }
    }
    
    console.log('Daily menu email job completed.');
  } catch (error) {
    console.error('Error in daily menu email job:', error);
  }
}

// Schedule daily emails at 6:30 AM
function scheduleDailyEmails() {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(6, 30, 0, 0); // 6:30 AM
  
  const timeUntilFirstEmail = tomorrow.getTime() - now.getTime();
  
  console.log(`Daily emails scheduled for 6:30 AM. First email in ${Math.round(timeUntilFirstEmail / (1000 * 60 * 60))} hours.`);
  
  // Send first email at scheduled time
  setTimeout(() => {
    sendDailyMenuEmails();
    
    // Then send every 24 hours
    setInterval(sendDailyMenuEmails, 24 * 60 * 60 * 1000);
  }, timeUntilFirstEmail);
}

// Start the daily email scheduler
scheduleDailyEmails();
const emailService = new EmailService();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}-${file.originalname}`;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});

// Middleware
app.use(cors({
    origin: true,
    credentials: true
}));
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Session middleware
app.use(session({
    secret: JWT_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, message: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ success: false, message: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// Function to scrape the C4 Dining Hall menu using Puppeteer
async function scrapeMenu(diningHallId) {
  let browser;
  
  try {
    console.log('Launching browser...');
    browser = await puppeteer.launch({
      headless: true, // Run in background without showing browser window
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    
    // Set user agent
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
    
    const diningHall = diningHalls[diningHallId];
    if (!diningHall) {
      throw new Error(`Unknown dining hall: ${diningHallId}`);
    }
    
    console.log(`Navigating to ${diningHall.name} page...`);
    await page.goto(diningHall.url, {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    console.log('Page loaded, waiting for menu to load...');
    
    // Wait for the menu container to be present
    await page.waitForSelector('#menuItems', { timeout: 10000 });
    
    // Wait a bit more for dynamic content to load
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    console.log('Looking for meal sections to click...');
    
    // Browser is now running in headless mode (no popup windows)
    
    // Extract menu data by clicking on each meal section
    const menuData = await page.evaluate(async () => {
      const organizedMenu = {
        'BREAKFAST': [],
        'MORNING BREAK': [],
        'LUNCH': [],
        'AFTERNOON SNACK': [],
        'DINNER': [],
        'GENERAL': []
      };
      
      // Look for meal sections more specifically
      const mealSections = ['BREAKFAST', 'MORNING BREAK', 'LUNCH', 'AFTERNOON SNACK', 'DINNER'];
      
      for (const section of mealSections) {
        console.log(`Looking for ${section} section...`);
        
        // Try multiple selectors to find the section
        let sectionElement = null;
        
        // Method 1: Look for exact text match
        const allElements = Array.from(document.querySelectorAll('*'));
        sectionElement = allElements.find(el => el.textContent.trim() === section);
        
        if (!sectionElement) {
          // Method 2: Look for elements containing the section name
          sectionElement = allElements.find(el => 
            el.textContent.trim().includes(section) && 
            el.textContent.trim().length < 50
          );
        }
        
        if (sectionElement) {
          console.log(`Found ${section} section element:`, sectionElement.tagName, sectionElement.className);
          
          // First, try to find menu items without clicking (they might already be visible)
          const menuContainer = document.getElementById('menuItems');
          if (menuContainer) {
            console.log(`Looking for ${section} items in menu container...`);
            
            // Look for all text elements in the menu container
            const allElements = menuContainer.querySelectorAll('*');
            allElements.forEach(item => {
              const itemText = item.textContent.trim();
              if (itemText && 
                  itemText !== section && 
                  itemText.length > 3 && 
                  itemText.length < 100 &&
                  !itemText.includes('BREAKFAST') &&
                  !itemText.includes('LUNCH') &&
                  !itemText.includes('DINNER') &&
                  !itemText.includes('MORNING BREAK') &&
                  !itemText.includes('AFTERNOON SNACK') &&
                  !itemText.includes('Skip') &&
                  !itemText.includes('arrow') &&
                  !itemText.includes('Nutrition') &&
                  !itemText.includes('Calculator') &&
                  !itemText.includes('Allergen') &&
                  !itemText.includes('Diet') &&
                  !itemText.includes('Click') &&
                  !itemText.includes('cal') &&
                  !itemText.includes('mg') &&
                  !itemText.includes('g') &&
                  !itemText.match(/^\d+$/) &&
                  !itemText.match(/^[A-Z\s]+$/) &&
                  organizedMenu[section].length < 50) {
                
                // Be very inclusive - capture everything that could be a food item
                // Only filter out obvious non-food items
                const isJustNumbers = itemText.match(/^\d+$/);
                const isJustCalories = itemText.match(/^\d+\s*cal$/i);
                const isNavigationText = itemText.includes('Skip') || itemText.includes('arrow') || itemText.includes('Click');
                const isGenericSubheading = itemText === 'MISCELLANEOUS' || itemText === 'SAVORY' || itemText === 'SIZZLE' || itemText === 'SALAD' || itemText === 'CONDIMENT/GARNISH' || itemText === 'ENTREE - MEAL' || itemText === 'ENTREE - SALAD' || itemText === 'SANDWICH - COLD' || itemText === 'SANDWICH - HOT' || itemText === 'STOCK & SAUCE';
                
                if (!isJustNumbers && !isJustCalories && !isNavigationText && !isGenericSubheading) {
                  // Clean up the text by removing "Contains" and other unwanted text
                  let cleanText = itemText.replace(/Contains.*$/i, '').trim();
                  cleanText = cleanText.replace(/Per Ounce.*$/i, '').trim();
                  cleanText = cleanText.replace(/Per Serving.*$/i, '').trim();
                  cleanText = cleanText.replace(/^\d+\s*cal.*$/i, '').trim(); // Remove calorie info
                  cleanText = cleanText.replace(/^\d+\s*mg.*$/i, '').trim(); // Remove mg info
                  cleanText = cleanText.replace(/^\d+\s*g.*$/i, '').trim(); // Remove g info
                  
                  if (cleanText && cleanText.length > 2 && cleanText.length < 100) {
                    organizedMenu[section].push(cleanText);
                    console.log(`Added to ${section}: ${cleanText}`);
                  }
                }
              }
            });
          }
          
          // Look for clickable elements in the section
          const parentContainer = sectionElement.closest('div') || sectionElement.parentElement;
          if (parentContainer) {
            console.log(`Parent container for ${section}:`, parentContainer.tagName, parentContainer.className);
            
            // Look for various types of clickable elements - be more aggressive
            const clickableSelectors = [
              'button',
              '[role="button"]',
              '.clickable',
              '[onclick]',
              '[data-toggle]',
              '[data-target]',
              '.dropdown-toggle',
              '.accordion-toggle',
              '.collapse-toggle',
              'h3',
              'h2',
              'h1',
              '.header',
              '.title',
              'div[class*="header"]',
              'div[class*="title"]',
              'div[class*="toggle"]',
              'div[class*="click"]',
              '*[class*="meal"]',
              '*[class*="section"]',
              '*[class*="breakfast"]',
              '*[class*="lunch"]',
              '*[class*="dinner"]',
              '*[class*="menu"]',
              '*[class*="item"]',
              '*[class*="food"]',
              '*[class*="dish"]',
              '*[class*="entree"]',
              '*[class*="side"]',
              'div',
              'span',
              'p'
            ];
            
            let clickableElement = null;
            for (const selector of clickableSelectors) {
              const elements = parentContainer.querySelectorAll(selector);
              if (elements.length > 0) {
                clickableElement = elements[0];
                console.log(`Found clickable element for ${section} with selector: ${selector}`);
                break;
              }
            }
            
            // Also try clicking the section element itself
            if (!clickableElement) {
              clickableElement = sectionElement;
            }
            
            if (clickableElement) {
              try {
                console.log(`Clicking element for ${section}...`);
                clickableElement.click();
                
                // Wait for content to load
                await new Promise(resolve => setTimeout(resolve, 2000));
                
                // Look for menu items that appeared
                const allElementsAfterClick = parentContainer.querySelectorAll('*');
                allElementsAfterClick.forEach(item => {
                  const itemText = item.textContent.trim();
                  if (itemText && 
                      itemText !== section && 
                      itemText.length > 3 && 
                      itemText.length < 100 &&
                      !itemText.includes('BREAKFAST') &&
                      !itemText.includes('LUNCH') &&
                      !itemText.includes('DINNER') &&
                      !itemText.includes('MORNING BREAK') &&
                      !itemText.includes('AFTERNOON SNACK') &&
                      !itemText.includes('Skip') &&
                      !itemText.includes('arrow') &&
                      !itemText.includes('Nutrition') &&
                      !itemText.includes('Calculator') &&
                      !itemText.includes('Allergen') &&
                      !itemText.includes('Diet') &&
                      !itemText.includes('Click') &&
                      !itemText.includes('calories') &&
                      !itemText.includes('mg') &&
                      !itemText.includes('g') &&
                      !itemText.includes('cal') &&
                      !itemText.match(/^\d+$/) &&
                      !itemText.match(/^[A-Z\s]+$/) &&
                      organizedMenu[section].length < 50) {
                    
                    // Be very inclusive - capture everything that could be a food item
                    // Only filter out obvious non-food items
                    const isJustNumbers = itemText.match(/^\d+$/);
                    const isJustCalories = itemText.match(/^\d+\s*cal$/i);
                    const isNavigationText = itemText.includes('Skip') || itemText.includes('arrow') || itemText.includes('Click');
                    const isGenericSubheading = itemText === 'MISCELLANEOUS' || itemText === 'SAVORY' || itemText === 'SIZZLE' || itemText === 'SALAD' || itemText === 'CONDIMENT/GARNISH' || itemText === 'ENTREE - MEAL' || itemText === 'ENTREE - SALAD' || itemText === 'SANDWICH - COLD' || itemText === 'SANDWICH - HOT' || itemText === 'STOCK & SAUCE';
                    
                    if (!isJustNumbers && !isJustCalories && !isNavigationText && !isGenericSubheading) {
                      // Clean up the text by removing "Contains" and other unwanted text
                      let cleanText = itemText.replace(/Contains.*$/i, '').trim();
                      cleanText = cleanText.replace(/Per Ounce.*$/i, '').trim();
                      cleanText = cleanText.replace(/Per Serving.*$/i, '').trim();
                      cleanText = cleanText.replace(/^\d+\s*cal.*$/i, '').trim(); // Remove calorie info
                      cleanText = cleanText.replace(/^\d+\s*mg.*$/i, '').trim(); // Remove mg info
                      cleanText = cleanText.replace(/^\d+\s*g.*$/i, '').trim(); // Remove g info
                      
                      if (cleanText && cleanText.length > 2 && cleanText.length < 100) {
                        organizedMenu[section].push(cleanText);
                        console.log(`Added to ${section}: ${cleanText}`);
                      }
                    }
                  }
                });
              } catch (error) {
                console.log(`Error clicking element for ${section}:`, error.message);
              }
            } else {
              console.log(`No clickable element found for ${section}`);
            }
          }
        } else {
          console.log(`Section element not found for ${section}`);
        }
      }
      
      // Remove duplicates and empty categories
      Object.keys(organizedMenu).forEach(category => {
        organizedMenu[category] = [...new Set(organizedMenu[category])];
        if (organizedMenu[category].length === 0) {
          delete organizedMenu[category];
        }
      });
      
      return organizedMenu;
    });
    
    console.log('Menu data extracted:', menuData);
    
    // If no menu items found, try a different approach
    // Always use the text parsing approach as the primary method
    if (true) {
      
      console.log('No menu items found, trying alternative approach...');
      
      // Try to get any text that might be menu items
      const allText = await page.evaluate(() => {
        const menuContainer = document.getElementById('menuItems');
        if (menuContainer) {
          return menuContainer.textContent;
        }
        return '';
      });
      
      console.log('Menu container text:', allText.substring(0, 1000));
      
      // Let's also try to find all elements that contain specific food items to see if we can find the missing items
      const foodElements = await page.evaluate(() => {
        const elements = document.querySelectorAll('*');
        const foodItems = [];
        const searchTerms = ['Egg And Cheese Croissant', 'Turkey Sausage Links', 'Brown Sugar Glazed Sweet Potatoes', 'Scrambled Eggs', 'Bacon, Egg And Cheese Croissant'];
        
        searchTerms.forEach(term => {
          elements.forEach(el => {
            if (el.textContent.includes(term)) {
              foodItems.push(el.textContent.trim());
            }
          });
        });
        return foodItems;
      });
      console.log('Elements containing specific food terms:', foodElements);
      
      // Parse the raw text to extract menu items properly
      const rawMenuData = await page.evaluate(() => {
        // Function to group items by food type
        const groupItemsByType = (items) => {
          const groups = {
            'Pizza': [],
            'Soup': [],
            'Salad': [],
            'Sandwich': [],
            'Pasta': [],
            'Chicken': [],
            'Turkey': [],
            'Beef': [],
            'Pork': [],
            'Fish': [],
            'Vegetarian': [],
            'Dessert': [],
            'Bakery': [],
            'Beverage': [],
            'Other': []
          };
          
          items.forEach(item => {
            const lowerItem = item.toLowerCase();
            
            // Pizza items
            if (lowerItem.includes('pizza')) {
              groups['Pizza'].push(item);
            }
            // Soup items
            else if (lowerItem.includes('soup') || lowerItem.includes('chowder') || lowerItem.includes('bisque')) {
              groups['Soup'].push(item);
            }
            // Salad items
            else if (lowerItem.includes('salad')) {
              groups['Salad'].push(item);
            }
            // Sandwich items
            else if (lowerItem.includes('sandwich') || lowerItem.includes('burger') || lowerItem.includes('pita') || lowerItem.includes('baguette')) {
              groups['Sandwich'].push(item);
            }
            // Pasta items
            else if (lowerItem.includes('pasta') || lowerItem.includes('spaghetti') || lowerItem.includes('penne') || lowerItem.includes('cavatappi')) {
              groups['Pasta'].push(item);
            }
            // Chicken items
            else if (lowerItem.includes('chicken') || lowerItem.includes('nuggets') || lowerItem.includes('tenders')) {
              groups['Chicken'].push(item);
            }
            // Turkey items
            else if (lowerItem.includes('turkey')) {
              groups['Turkey'].push(item);
            }
            // Beef items
            else if (lowerItem.includes('beef') || lowerItem.includes('steak')) {
              groups['Beef'].push(item);
            }
            // Pork items
            else if (lowerItem.includes('pork') || lowerItem.includes('sausage') || lowerItem.includes('bacon')) {
              groups['Pork'].push(item);
            }
            // Fish items
            else if (lowerItem.includes('fish') || lowerItem.includes('tilapia') || lowerItem.includes('shrimp') || lowerItem.includes('clam')) {
              groups['Fish'].push(item);
            }
            // Vegetarian items
            else if (lowerItem.includes('vegan') || lowerItem.includes('tofu') || lowerItem.includes('vegetable') || lowerItem.includes('eggplant') || lowerItem.includes('rice') || lowerItem.includes('beans')) {
              groups['Vegetarian'].push(item);
            }
            // Dessert items
            else if (lowerItem.includes('cookie') || lowerItem.includes('chocolate') || lowerItem.includes('fudge') || lowerItem.includes('dessert') || lowerItem.includes('cake') || lowerItem.includes('pie')) {
              groups['Dessert'].push(item);
            }
            // Bakery items
            else if (lowerItem.includes('bread') || lowerItem.includes('toast') || lowerItem.includes('croissant') || lowerItem.includes('breadstick') || lowerItem.includes('baked')) {
              groups['Bakery'].push(item);
            }
            // Beverage items
            else if (lowerItem.includes('juice') || lowerItem.includes('soda') || lowerItem.includes('coffee') || lowerItem.includes('tea') || lowerItem.includes('water')) {
              groups['Beverage'].push(item);
            }
            // Everything else
            else {
              groups['Other'].push(item);
            }
          });
          
          // Sort each group alphabetically and combine them
          const result = [];
          Object.keys(groups).forEach(groupName => {
            if (groups[groupName].length > 0) {
              groups[groupName].sort();
              result.push(...groups[groupName]);
            }
          });
          
          return result;
        };
        const organizedMenu = {
          'BREAKFAST': [],
          'MORNING BREAK': [],
          'LUNCH': [],
          'AFTERNOON SNACK': [],
          'DINNER': [],
          'GENERAL': []
        };
        
        const menuContainer = document.getElementById('menuItems');
        if (menuContainer) {
          const fullText = menuContainer.textContent;
          console.log('Full menu text:', fullText);
          
          // Define subheadings to ignore (everything except main meal sections)
          const subheadingsToIgnore = [
            'MISCELLANEOUS', 'SAVORY', 'SIZZLE', 'SALAD', 'SLICE', 'SOUP', 'BAKERY',
            'CONDIMENT/GARNISH', 'DESSERT', 'DESSERTS', 'ENTREE', 'ENTREE - MEAL', 'ENTREE - SALAD',
            'PIZZA', 'SALAD DRESSING', 'SANDWICH - COLD', 'SANDWICH - HOT', 'SNACK',
            'STARCH', 'STOCK & SAUCE', 'VEGETABLE', 'MIX', 'SIMPLE SERVINGS', 'SPOONFUL',
            'MARINARA', 'PERIPHERALS', 'SHOWCASE', 'ULTIMATE', 'ULTIMATE OMLETE', 'FRY FACTORY',
            'GRAINS GONE GREAT'
          ];
          
          // Additional subheadings to ignore specifically for AFTERNOON SNACK
          const afternoonSnackSubheadingsToIgnore = [
            'VEGETABLE', 'STOCK & SAUCE', 'SNACK', 'SALAD DRESSING', 'CONDIMENT/GARNISH'
          ];
          
          // Specific items to ignore for AFTERNOON SNACK (items that appear under the ignored subheadings)
          const afternoonSnackItemsToIgnore = [
            // CONDIMENT/GARNISH items
            'Chives', 'Lime Wedge', 'Minced Cilantro', 'Bacon Jam', 'Cheddar Cheese', 
            'Pineapple Chutney', 'Dill Pickle Chip', 'Bbq Sauce', 'Roasted Garlic Cloves',
            // VEGETABLE items
            'Sliced Tomato', 'Shredded Lettuce', 'Green Leaf Lettuce', 'Sauteed Yellow Squash & Zucchini',
            'Cauliflower Mixed Vegetables', 'Sliced Fresh Red Onions',
            // STOCK & SAUCE items
            'Marinara Sauce', 'Poultry Gravy', 'Vegan Cheese Sauce', 'Spicy Roasted Pepper Cream Sauce',
            // SNACK items
            'Sea Salt Dusted Deli Chips',
            // SALAD DRESSING items
            'Lemon Basil Vinaigrette', 'DRESSINGLemon Basil Vinaigrette'
          ];

          // Taqueria items to ignore
          const taqueriaItemsToIgnore = [
            'TAQUERIA', 'Diced Red Onions', 'Fresh Tomatoes', 'Shredded Lettuce', 'Shredded Monterey Jack Cheese',
            'Sour Cream', 'Guacamole', 'Pico De Gallo', 'Picante Sauce', 'House Fried Tortilla Chips',
            'Cilantro Chicken Taco', 'Fish Taco', 'Cracked Black Pepper', 'Crushed Red Pepper Flakes',
            'TAQUERIADiced Red Onions', 'FRY FACTORYDisco Fries', 'LATE NIGHT', 'Linguine', 'Marinara Sauce',
            'Parmesan Cheese', 'Pesto Cream Sauce', 'Picante Sauce', 'Pico De Gallo', 'SCherry Cobbler With Biscuit Topping',
            'Shredded Lettuce', 'Shredded Monterey Jack Cheese', 'Simply Roasted Cauliflower', 'Sour Cream'
          ];
          
          // Split by meal sections
          const sections = fullText.split(/(BREAKFAST|MORNING BREAK|LUNCH|AFTERNOON SNACK|DINNER)/);
          
          for (let i = 0; i < sections.length; i += 2) {
            if (i + 1 < sections.length) {
              const sectionName = sections[i + 1];
              const sectionContent = sections[i + 2] || '';
              
              if (organizedMenu[sectionName]) {
                // Extract food items by looking for patterns in the text
                // Remove subheadings first
                let cleanContent = sectionContent;
                
                // Use different subheadings to ignore based on the section
                let subheadingsToUse = subheadingsToIgnore;
                if (sectionName === 'AFTERNOON SNACK') {
                  subheadingsToUse = [...subheadingsToIgnore, ...afternoonSnackSubheadingsToIgnore];
                }
                
                subheadingsToUse.forEach(subheading => {
                  cleanContent = cleanContent.replace(new RegExp(subheading, 'g'), '|');
                });
                
                // Split by the separator we created
                let items = cleanContent.split('|').map(item => item.trim()).filter(item => item.length > 0);
                
                // Further process items to extract complete food names
                let processedItems = [];
                items.forEach(item => {
                  // Look for food items that end with "Contains" or calorie info
                  const foodMatches = item.match(/([A-Z][^|]*?)(?=Contains|\d+\s*cal|$)/g);
                  if (foodMatches) {
                    foodMatches.forEach(match => {
                      const cleanMatch = match.trim();
                      if (cleanMatch.length > 2) {
                        processedItems.push(cleanMatch);
                      }
                    });
                  } else {
                    // If no pattern match, try to extract words that look like food items
                    const words = item.split(/(?=[A-Z][a-z])/).map(word => word.trim()).filter(word => word.length > 2);
                    processedItems.push(...words);
                  }
                });
                
                items = processedItems;
                
                items.forEach(item => {
                  // Clean up the item
                  let cleanItem = item.replace(/Contains.*$/i, '').trim();
                  cleanItem = cleanItem.replace(/Per Ounce.*$/i, '').trim();
                  cleanItem = cleanItem.replace(/Per Serving.*$/i, '').trim();
                  cleanItem = cleanItem.replace(/^\d+\s*cal.*$/i, '').trim();
                  cleanItem = cleanItem.replace(/^\d+\s*mg.*$/i, '').trim();
                  cleanItem = cleanItem.replace(/^\d+\s*g.*$/i, '').trim();
                  cleanItem = cleanItem.replace(/MEALWild/g, '').trim();
                  
                  // Remove extra "S" prefix that sometimes gets concatenated from subheadings
                  if (cleanItem.startsWith('S') && cleanItem.length > 1 && cleanItem[1] === cleanItem[1].toUpperCase()) {
                    cleanItem = cleanItem.substring(1);
                  }
                  
                  // Skip if it's a subheading to ignore
                  let subheadingsToCheck = subheadingsToIgnore;
                  if (sectionName === 'AFTERNOON SNACK') {
                    subheadingsToCheck = [...subheadingsToIgnore, ...afternoonSnackSubheadingsToIgnore];
                  }
                  
                  if (subheadingsToCheck.includes(cleanItem)) {
                    return;
                  }
                  
                  // Skip specific items for AFTERNOON SNACK
                  if (sectionName === 'AFTERNOON SNACK' && afternoonSnackItemsToIgnore.includes(cleanItem)) {
                    return;
                  }
                  
                  // Skip Taqueria items
                  if (taqueriaItemsToIgnore.includes(cleanItem)) {
                    return;
                  }
                  
                  // Skip if it's just a meal section name repeated
                  if (cleanItem === sectionName) {
                    return;
                  }
                  
                  // Skip "Have A Nice Day" placeholder
                  if (cleanItem === 'Have A Nice Day') {
                    return;
                  }
                  
                  // Skip if it's just numbers or very short text
                  if (cleanItem.match(/^\d+$/) || cleanItem.length < 3 || cleanItem.length > 100) {
                    return;
                  }
                  
                  // Skip navigation and UI text
                  if (cleanItem.includes('Skip') || cleanItem.includes('arrow') || cleanItem.includes('Click') ||
                      cleanItem.includes('Nutrition') || cleanItem.includes('Calculator') || cleanItem.includes('Allergen') ||
                      cleanItem.includes('Diet') || cleanItem.includes('Item') || cleanItem.includes('added to')) {
                    return;
                  }
                  
                  // Add the item if it looks like a food item
                  if (cleanItem && cleanItem.length > 2 && cleanItem.length < 100) {
                    organizedMenu[sectionName].push(cleanItem);
                    console.log(`Added to ${sectionName}: ${cleanItem}`);
                  }
                });
              }
            }
          }
        }
        
        // Remove duplicates, group by food type, and clean up empty categories
        Object.keys(organizedMenu).forEach(category => {
          organizedMenu[category] = [...new Set(organizedMenu[category])];
          
          // Group items by food type for better organization
          const groupedItems = groupItemsByType(organizedMenu[category]);
          organizedMenu[category] = groupedItems;
          
          if (organizedMenu[category].length === 0) {
            delete organizedMenu[category];
          }
        });
        
        return organizedMenu;
      });
      
      if (rawMenuData && Object.keys(rawMenuData).length > 0) {
        console.log('Raw menu data extracted:', rawMenuData);
        return rawMenuData;
      }
      
      return {
        'GENERAL': ['Menu items are available but could not be automatically extracted. The dropdowns may need to be clicked manually to reveal the menu items.']
      };
    }
    
    return menuData;
    
  } catch (error) {
    console.error('Error scraping menu with Puppeteer:', error);
    return {
      'GENERAL': [`Error loading menu: ${error.message}. Please try again later.`]
    };
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// Authentication endpoints
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        
        if (!username || !email || !password) {
            return res.status(400).json({ success: false, message: 'All fields are required' });
        }
        
        if (password.length < 6) {
            return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
        }
        
        // Validate Binghamton email
        if (!email.endsWith('@binghamton.edu')) {
            return res.status(400).json({ success: false, message: 'Please use your Binghamton University email address (@binghamton.edu)' });
        }
        
        // Generate verification token
        const verificationToken = uuidv4();
        
        const user = await db.createUser(username, email, password, verificationToken);
        
        // Send verification email
        const emailResult = await emailService.sendVerificationEmail(email, username, verificationToken);
        
        if (!emailResult.success) {
            console.error('Failed to send verification email:', emailResult.error);
            return res.status(500).json({ success: false, message: 'Registration successful but failed to send verification email. Please contact support.' });
        }
        
        res.json({ 
            success: true, 
            message: 'Registration successful! Please check your email to verify your account.',
            user: { id: user.id, username: user.username, email: user.email }
        });
    } catch (error) {
        console.error('Registration error:', error);
        if (error.message.includes('UNIQUE constraint failed')) {
            res.status(400).json({ success: false, message: 'Username or email already exists' });
        } else {
            res.status(500).json({ success: false, message: 'Registration failed' });
        }
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ success: false, message: 'Username and password are required' });
        }
        
        const user = await db.getUserByUsername(username);
        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
        
        const isValidPassword = await db.verifyPassword(password, user.password_hash);
        if (!isValidPassword) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
        
        // Check if email is verified
        if (!user.is_verified) {
            return res.status(401).json({ 
                success: false, 
                message: 'Please verify your email address before logging in. Check your email for a verification link.' 
            });
        }
        
        const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
        
        res.json({ 
            success: true, 
            token, 
            user: { id: user.id, username: user.username, email: user.email } 
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Login failed' });
    }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
    try {
        const user = await db.getUserById(req.user.id);
        res.json({ success: true, user });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ success: false, message: 'Failed to get user data' });
    }
});

// Email verification endpoint
app.get('/api/auth/verify', async (req, res) => {
    try {
        const { token } = req.query;
        
        if (!token) {
            return res.redirect('/verify?status=error&message=' + encodeURIComponent('Verification token is required'));
        }
        
        const result = await db.verifyUser(token);
        
        if (result.changes === 0) {
            return res.redirect('/verify?status=error&message=' + encodeURIComponent('Invalid or expired verification token'));
        }
        
        // Get user info to send welcome email
        const user = await db.getUserByVerificationToken(token);
        if (user) {
            await emailService.sendWelcomeEmail(user.email, user.username);
        }
        
        res.redirect('/verify?status=success&message=' + encodeURIComponent('Email verified successfully! You can now rate and comment on food items.'));
    } catch (error) {
        console.error('Verification error:', error);
        res.status(500).json({ success: false, message: 'Verification failed' });
    }
});

// Rating endpoints
app.post('/api/rating', authenticateToken, async (req, res) => {
    try {
        const { foodItem, rating } = req.body;
        
        if (!foodItem || !rating || rating < 0.5 || rating > 5) {
            return res.status(400).json({ success: false, message: 'Valid food item and rating (0.5-5) required' });
        }
        
        await db.addRating(req.user.id, foodItem, rating);
        const averageRating = await db.getAverageRating(foodItem);
        
        res.json({ success: true, rating: averageRating });
    } catch (error) {
        console.error('Rating error:', error);
        res.status(500).json({ success: false, message: 'Failed to add rating' });
    }
});

app.delete('/api/rating', authenticateToken, async (req, res) => {
    try {
        const { foodItem } = req.body;
        
        if (!foodItem) {
            return res.status(400).json({ success: false, message: 'Food item required' });
        }
        
        await db.removeRating(req.user.id, foodItem);
        const averageRating = await db.getAverageRating(foodItem);
        
        res.json({ success: true, rating: averageRating });
    } catch (error) {
        console.error('Clear rating error:', error);
        res.status(500).json({ success: false, message: 'Failed to clear rating' });
    }
});

app.get('/api/rating/:foodItem', async (req, res) => {
    try {
        const { foodItem } = req.params;
        const averageRating = await db.getAverageRating(foodItem);
        res.json({ success: true, rating: averageRating });
    } catch (error) {
        console.error('Get rating error:', error);
        res.status(500).json({ success: false, message: 'Failed to get rating' });
    }
});

// Comment endpoints
app.post('/api/comment', authenticateToken, async (req, res) => {
    try {
        const { foodItem, comment } = req.body;
        
        if (!foodItem || !comment || comment.trim().length === 0) {
            return res.status(400).json({ success: false, message: 'Food item and comment are required' });
        }
        
        if (comment.length > 500) {
            return res.status(400).json({ success: false, message: 'Comment must be less than 500 characters' });
        }
        
        await db.addComment(req.user.id, foodItem, comment.trim());
        const comments = await db.getComments(foodItem, 5);
        
        res.json({ success: true, comments });
    } catch (error) {
        console.error('Comment error:', error);
        res.status(500).json({ success: false, message: 'Failed to add comment' });
    }
});

app.put('/api/comment/:commentId', authenticateToken, async (req, res) => {
    try {
        const { commentId } = req.params;
        const { comment } = req.body;
        
        if (!comment || comment.trim().length === 0) {
            return res.status(400).json({ success: false, message: 'Comment is required' });
        }
        
        if (comment.length > 500) {
            return res.status(400).json({ success: false, message: 'Comment must be less than 500 characters' });
        }
        
        // Check if comment exists and belongs to user
        const existingComment = await db.getCommentById(commentId);
        if (!existingComment) {
            return res.status(404).json({ success: false, message: 'Comment not found' });
        }
        
        if (existingComment.user_id !== req.user.id) {
            return res.status(403).json({ success: false, message: 'You can only edit your own comments' });
        }
        
        const result = await db.updateComment(commentId, req.user.id, comment.trim());
        
        if (result.changes === 0) {
            return res.status(400).json({ success: false, message: 'Failed to update comment' });
        }
        
        const comments = await db.getComments(existingComment.food_item, 5);
        res.json({ success: true, comments });
    } catch (error) {
        console.error('Comment update error:', error);
        res.status(500).json({ success: false, message: 'Failed to update comment' });
    }
});

app.delete('/api/comment/:commentId', authenticateToken, async (req, res) => {
    try {
        const { commentId } = req.params;
        
        // Check if comment exists and belongs to user
        const existingComment = await db.getCommentById(commentId);
        if (!existingComment) {
            return res.status(404).json({ success: false, message: 'Comment not found' });
        }
        
        if (existingComment.user_id !== req.user.id) {
            return res.status(403).json({ success: false, message: 'You can only delete your own comments' });
        }
        
        const result = await db.deleteComment(commentId, req.user.id);
        
        if (result.changes === 0) {
            return res.status(400).json({ success: false, message: 'Failed to delete comment' });
        }
        
        const comments = await db.getComments(existingComment.food_item, 5);
        res.json({ success: true, comments });
    } catch (error) {
        console.error('Comment delete error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete comment' });
    }
});

app.get('/api/comments/:foodItem', async (req, res) => {
    try {
        const { foodItem } = req.params;
        const limit = parseInt(req.query.limit) || 10;
        const comments = await db.getComments(foodItem, limit);
        res.json({ success: true, comments });
    } catch (error) {
        console.error('Get comments error:', error);
        res.status(500).json({ success: false, message: 'Failed to get comments' });
    }
});

// API endpoint to get menu with ratings and comments
app.get('/api/menu/:diningHall?', async (req, res) => {
  try {
    const diningHallId = req.params.diningHall || 'c4'; // Default to C4
    
    if (!diningHalls[diningHallId]) {
      return res.status(400).json({
        success: false,
        error: 'Invalid dining hall',
        message: `Dining hall '${diningHallId}' not found`
      });
    }
    
    // Check if we have cached menu items and it's from today
    const today = new Date().toDateString();
    const cacheDate = menuCache[diningHallId].lastScraped ? new Date(menuCache[diningHallId].lastScraped).toDateString() : null;
    
    let menuItems;
    let cached = false;
    
    if (menuCache[diningHallId].data && cacheDate === today) {
      console.log(`Using cached menu items for ${diningHalls[diningHallId].name}, fetching fresh ratings/comments`);
      // Use cached menu items but fetch fresh ratings and comments
      menuItems = menuCache[diningHallId].data;
      cached = true;
    } else {
      console.log(`Scraping fresh menu data for ${diningHalls[diningHallId].name}...`);
      // Scrape fresh menu items
      const scrapedMenu = await scrapeMenu(diningHallId);
      menuItems = scrapedMenu;
      
      // Update cache with fresh menu items
      menuCache[diningHallId].data = scrapedMenu;
      menuCache[diningHallId].timestamp = new Date().toISOString();
      menuCache[diningHallId].lastScraped = new Date().toISOString();
    }
    
    // Always fetch fresh ratings and comments
    const menuWithRatings = await db.getMenuDataWithRatings(menuItems);
    
    res.json({
      success: true,
      data: menuWithRatings,
      diningHall: {
        id: diningHallId,
        name: diningHalls[diningHallId].name,
        icon: diningHalls[diningHallId].icon
      },
      timestamp: menuCache[diningHallId].timestamp,
      cached: cached
    });
  } catch (error) {
    console.error('Error fetching menu:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch menu',
      message: error.message
    });
  }
});

// API endpoint to force refresh menu (bypass cache)
app.post('/api/menu/:diningHall/refresh', async (req, res) => {
  try {
    const diningHallId = req.params.diningHall || 'c4';
    
    if (!diningHalls[diningHallId]) {
      return res.status(400).json({
        success: false,
        error: 'Invalid dining hall',
        message: `Dining hall '${diningHallId}' not found`
      });
    }
    
    console.log(`Force refreshing menu data for ${diningHalls[diningHallId].name}...`);
    
    // Clear cache for this dining hall
    menuCache[diningHallId].data = null;
    menuCache[diningHallId].timestamp = null;
    menuCache[diningHallId].lastScraped = null;
    
    const menu = await scrapeMenu(diningHallId);
    const menuWithRatings = await db.getMenuDataWithRatings(menu);
    
    // Update cache with fresh menu items
    menuCache[diningHallId].data = menu;
    menuCache[diningHallId].timestamp = new Date().toISOString();
    menuCache[diningHallId].lastScraped = new Date().toISOString();
    
    res.json({
      success: true,
      data: menuWithRatings,
      diningHall: {
        id: diningHallId,
        name: diningHalls[diningHallId].name,
        icon: diningHalls[diningHallId].icon
      },
      timestamp: menuCache[diningHallId].timestamp,
      cached: false
    });
  } catch (error) {
    console.error('Error refreshing menu:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to refresh menu',
      message: error.message
    });
  }
});

// Email subscription endpoints
app.post('/api/subscribe', async (req, res) => {
  try {
    const { email, diningHall } = req.body;
    
    if (!email || !diningHall) {
      return res.status(400).json({
        success: false,
        error: 'Email and dining hall are required'
      });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }
    
    // Validate dining hall
    if (!diningHalls[diningHall]) {
      return res.status(400).json({
        success: false,
        error: 'Invalid dining hall'
      });
    }
    
    // Generate unsubscribe token
    const unsubscribeToken = require('crypto').randomBytes(32).toString('hex');
    
    // Add subscription to database
    await db.addSubscription(email, diningHall, unsubscribeToken);
    
    // Send confirmation email
    try {
      const unsubscribeUrl = `http://localhost:3000/unsubscribe?token=${unsubscribeToken}`;
      const confirmationHtml = confirmationTemplate({
        diningHallName: diningHalls[diningHall].name,
        diningHallIcon: diningHalls[diningHall].icon,
        userEmail: email,
        unsubscribeUrl: unsubscribeUrl
      });
      
      await emailService.sendEmail({
        to: email,
        subject: `Subscription Confirmed - ${diningHalls[diningHall].name} Daily Menu Updates`,
        html: confirmationHtml
      });
      
      console.log(`Confirmation email sent to ${email} for ${diningHalls[diningHall].name}`);
    } catch (emailError) {
      console.error(`Error sending confirmation email to ${email}:`, emailError);
      // Don't fail the subscription if email fails
    }
    
    res.json({
      success: true,
      message: `Successfully subscribed to ${diningHalls[diningHall].name} daily menu updates! Check your email for confirmation.`
    });
  } catch (error) {
    console.error('Subscription error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to subscribe to email updates'
    });
  }
});

app.get('/api/unsubscribe/:token', async (req, res) => {
  try {
    const { token } = req.params;
    
    const subscription = await db.getSubscriptionByToken(token);
    if (!subscription) {
      return res.status(404).json({
        success: false,
        error: 'Invalid unsubscribe link'
      });
    }
    
    await db.unsubscribeByToken(token);
    
    res.json({
      success: true,
      message: `Successfully unsubscribed from ${diningHalls[subscription.dining_hall].name} daily menu updates.`
    });
  } catch (error) {
    console.error('Unsubscribe error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to unsubscribe'
    });
  }
});

app.get('/api/subscription-status', async (req, res) => {
  try {
    const { email, diningHall } = req.query;
    
    if (!email || !diningHall) {
      return res.status(400).json({
        success: false,
        error: 'Email and dining hall are required'
      });
    }
    
    const isSubscribed = await db.isSubscribed(email, diningHall);
    
    res.json({
      success: true,
      isSubscribed: isSubscribed
    });
  } catch (error) {
    console.error('Subscription status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check subscription status'
    });
  }
});

// Test email endpoint
app.post('/api/test-email', async (req, res) => {
  try {
    const { email, diningHall } = req.body;
    
    if (!email || !diningHall) {
      return res.status(400).json({
        success: false,
        error: 'Email and dining hall are required'
      });
    }
    
    // Get fresh menu data for this dining hall
    const menuData = await scrapeMenu(diningHall);
    
    if (!menuData || Object.keys(menuData).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No menu data available for this dining hall'
      });
    }
    
    const hall = diningHalls[diningHall];
    const currentDate = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    // Generate a test unsubscribe token
    const testUnsubscribeToken = 'test-token-' + require('crypto').randomBytes(16).toString('hex');
    const unsubscribeUrl = `http://localhost:3000/unsubscribe?token=${testUnsubscribeToken}`;
    
    const emailHtml = emailTemplate({
      diningHallName: hall.name,
      diningHallIcon: hall.icon,
      currentDate: currentDate,
      menuSections: menuData,
      unsubscribeUrl: unsubscribeUrl
    });
    
    await emailService.sendEmail({
      to: email,
      subject: `[TEST] Daily Menu - ${hall.name} - ${currentDate}`,
      html: emailHtml
    });
    
    res.json({
      success: true,
      message: `Test email sent to ${email} for ${hall.name}`
    });
  } catch (error) {
    console.error('Test email error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send test email'
    });
  }
});

// Serve the landing page
app.get('/landing', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'landing.html'));
});

// Serve the main page (check if dining hall is selected)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve verification page
app.get('/verify', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'verify.html'));
});

// Serve unsubscribe page
app.get('/unsubscribe', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'unsubscribe.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Visit the application at the provided URL`);
});
