const express = require('express');
const puppeteer = require('puppeteer');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Function to scrape the C4 Dining Hall menu using Puppeteer
async function scrapeC4Menu() {
  let browser;
  
  try {
    console.log('Launching browser...');
    browser = await puppeteer.launch({
      headless: false, // Set to false to see what's happening
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    
    // Set user agent
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
    
    console.log('Navigating to C4 Dining Hall page...');
    await page.goto('https://binghamton.sodexomyway.com/en-us/locations/c4-dining-hall', {
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    console.log('Page loaded, waiting for menu to load...');
    
    // Wait for the menu container to be present
    await page.waitForSelector('#menuItems', { timeout: 10000 });
    
    // Wait a bit more for dynamic content to load
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    console.log('Looking for meal sections to click...');
    
    // Take a screenshot to see what we're working with
    await page.screenshot({ path: 'debug-screenshot.png' });
    console.log('Screenshot saved as debug-screenshot.png');
    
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
          
          // Look for clickable elements in the section
          const parentContainer = sectionElement.closest('div') || sectionElement.parentElement;
          if (parentContainer) {
            console.log(`Parent container for ${section}:`, parentContainer.tagName, parentContainer.className);
            
            // Look for various types of clickable elements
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
              '.title'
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
                      organizedMenu[section].length < 20) {
                    
                    // Check if this looks like a food item
                    const foodKeywords = [
                      'pizza', 'pasta', 'salad', 'sandwich', 'burger', 'chicken', 'beef', 'pork', 'fish', 'soup',
                      'rice', 'noodles', 'bread', 'roll', 'bagel', 'muffin', 'pancake', 'waffle', 'eggs', 'bacon',
                      'sausage', 'cheese', 'milk', 'juice', 'coffee', 'tea', 'soda', 'water', 'fruit', 'vegetable',
                      'potato', 'fries', 'chips', 'cookies', 'cake', 'pie', 'ice cream', 'yogurt', 'cereal',
                      'oatmeal', 'granola', 'smoothie', 'wrap', 'burrito', 'taco', 'quesadilla', 'lasagna',
                      'spaghetti', 'macaroni', 'meatball', 'turkey', 'ham', 'salami', 'lettuce', 'tomato',
                      'onion', 'pepper', 'mushroom', 'broccoli', 'carrot', 'apple', 'banana', 'orange',
                      'strawberry', 'blueberry', 'grape', 'lemon', 'lime', 'avocado', 'cucumber', 'spinach'
                    ];
                    
                    const hasFoodKeyword = foodKeywords.some(keyword => 
                      itemText.toLowerCase().includes(keyword)
                    );
                    
                    if (hasFoodKeyword || 
                        itemText.match(/^[A-Z][a-z]+ [A-Z][a-z]+/) || // Title Case words
                        itemText.match(/^[A-Z][a-z]+$/) || // Single title case word
                        itemText.includes('with ') || // "with" descriptions
                        itemText.includes('and ') || // "and" descriptions
                        itemText.includes('served with') || // Served with descriptions
                        itemText.includes('fresh ') || // Fresh ingredients
                        itemText.includes('grilled ') || // Grilled items
                        itemText.includes('baked ') || // Baked items
                        itemText.includes('fried ') || // Fried items
                        itemText.includes('seasoned ')) { // Seasoned items
                      
                      // Clean up the text by removing "Contains" and other unwanted text
                      let cleanText = itemText.replace(/Contains.*$/i, '').trim();
                      cleanText = cleanText.replace(/Per Ounce.*$/i, '').trim();
                      cleanText = cleanText.replace(/Per Serving.*$/i, '').trim();
                      
                      if (cleanText && cleanText.length > 2) {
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
    if (!menuData || Object.keys(menuData).length === 0 || 
        Object.values(menuData).every(arr => arr.length === 0)) {
      
      console.log('No menu items found, trying alternative approach...');
      
      // Try to get any text that might be menu items
      const allText = await page.evaluate(() => {
        const menuContainer = document.getElementById('menuItems');
        if (menuContainer) {
          return menuContainer.textContent;
        }
        return '';
      });
      
      console.log('Menu container text:', allText.substring(0, 500));
      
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

// API endpoint to get menu
app.get('/api/menu', async (req, res) => {
  try {
    const menu = await scrapeC4Menu();
    res.json({
      success: true,
      data: menu,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch menu',
      message: error.message
    });
  }
});

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Visit http://localhost:3000 to see the menu application`);
});
