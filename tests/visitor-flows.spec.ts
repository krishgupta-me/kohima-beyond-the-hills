import {expect,test} from '@playwright/test';
import routes from '../src/routes.json' with {type:'json'};
import destinations from '../src/destinations.json' with {type:'json'};
import {stories} from '../src/editorial';

const pages=[...Object.keys(routes),...destinations.map(place=>'/discover/'+place.slug),...stories.map(story=>'/culture/'+story.slug),'/missing-page'];
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  test(`all pages and internal links at ${viewport.width}px`,async({page,request})=>{
    await page.setViewportSize(viewport);
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    for(const url of pages) {
      await page.goto(url);
      await expect(page.locator('main h1')).toBeVisible();
      if(url!=='/credits') await expect(page.locator('main figcaption')).toHaveCount(0);
      const paths=await page.locator('a[href^="/"]').evaluateAll(anchors=>anchors.map(node=>new URL((node as HTMLAnchorElement).href).pathname));
      expect(paths.filter(path=>!pages.includes(path)&&path!=='/journey/'),`links on ${url}`).toEqual([]);
      const geometry=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth}));
      expect(geometry.page,`horizontal overflow on ${url}`).toBeLessThanOrEqual(geometry.viewport);
      const images=await page.locator('main img').evaluateAll(nodes=>[...new Set(nodes.map(node=>(node as HTMLImageElement).getAttribute('src')!))]);
      for(const path of images.filter(path=>path.startsWith('/photos/'))) expect((await request.head(path)).ok(),path).toBe(true);
    }
    expect(errors).toEqual([]);
  });
}

test('find, save, add, edit, export, share and clear a trip',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/discover');
  await page.getByRole('searchbox',{name:'Search destinations'}).fill('dzukou');
  await page.getByRole('button',{name:'Heritage',exact:true}).click();
  await expect(page.getByRole('heading',{name:'No places found.'})).toBeVisible();
  await page.getByRole('button',{name:'Nature',exact:true}).click();
  await expect(page.getByText('1 place found')).toBeVisible();
  await page.getByRole('link',{name:'Dzükou Valley',exact:true}).click();
  await page.getByRole('button',{name:'Save place Dzükou Valley'}).click();
  await page.getByRole('button',{name:'Add to itinerary Dzükou Valley'}).click();
  await page.reload();
  await expect(page.getByRole('button',{name:'Saved Dzükou Valley'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Next photograph'}).click();
  await expect(page.getByText('2 of 2')).toBeVisible();
  await page.getByRole('link',{name:'Saved places, 1 saved'}).click();
  await expect(page).toHaveURL(/\/saved$/);
  await expect(page.getByRole('heading',{name:'Dzükou Valley',exact:true,level:2})).toBeVisible();
  await page.getByRole('link',{name:'Open itinerary'}).click();
  await expect(page.getByRole('region',{name:'Day 1'}).getByRole('link',{name:'Dzükou Valley'})).toBeVisible();
  await page.getByLabel('Number of travel days').selectOption('3');
  await page.getByLabel('Preferred activity level').selectOption('Strenuous');
  await page.getByLabel('Travel pace').selectOption('Slow');
  await page.getByRole('checkbox',{name:/Dzükou Valley/}).check();
  await page.getByRole('button',{name:'Suggest itinerary'}).click();
  await page.getByRole('button',{name:'Replace stops'}).click();
  await expect(page.getByRole('region',{name:'Day 3'})).toBeVisible();
  await page.getByLabel('Itinerary name').fill('Ridges & remembrance');
  const day1=page.getByRole('region',{name:'Day 1'});
  await day1.getByLabel('Add a stop to day 1').selectOption('dimapur-airport');
  await day1.getByRole('button',{name:'Move Dimapur Airport earlier'}).click();
  await expect(day1.locator('.trip-stop').first()).toContainText('Dimapur Airport');
  await day1.getByLabel('Move Dimapur Airport to another day').selectOption('1');
  const day2=page.getByRole('region',{name:'Day 2'});
  await expect(day2.getByRole('link',{name:'Dimapur Airport'})).toBeVisible();
  await day2.getByLabel('Replace Dimapur Airport').selectOption('japfu-peak');
  await day2.getByRole('button',{name:'Remove Japfü Peak'}).click();
  await expect(day2.getByRole('link',{name:'Japfü Peak'})).toHaveCount(0);
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export text'}).click();
  expect((await download).suggestedFilename()).toBe('kohima-itinerary.txt');
  await page.evaluate(()=>{window.print=()=>{document.documentElement.setAttribute('data-print','called');};});
  await page.getByRole('button',{name:'Print',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-print','called');
  await page.getByRole('button',{name:'Share',exact:true}).click();
  const link=await page.getByLabel('Itinerary link').inputValue();
  const other=await context.newPage();
  await other.goto(link);
  await expect(other.getByRole('button',{name:'Use shared itinerary'})).toBeVisible();
  await other.getByRole('button',{name:'Use shared itinerary'}).click();
  await other.reload();
  await expect(other.getByLabel('Itinerary name')).toHaveValue('Ridges & remembrance');
  await other.getByRole('link',{name:'Saved places',exact:true}).first().click();
  await other.getByRole('button',{name:'Clear saved data'}).click();
  await other.getByRole('button',{name:'Clear saved data'}).click();
  await expect(other.getByRole('heading',{name:'No saved places yet.'})).toBeVisible();
  await other.getByRole('link',{name:'Open itinerary'}).click();
  await expect(other.getByLabel('Itinerary name')).toHaveValue('My Kohima journey');
});

test('map category, pin, zoom and destination list',async({page})=>{
  await page.goto('/map?place=khonoma');
  await expect(page.getByRole('heading',{name:'Khonoma',exact:true})).toBeVisible();
  await expect(page.locator('.leaflet-marker-icon').first()).toBeVisible();
  await page.getByRole('button',{name:'Zoom in'}).click();
  await page.getByRole('button',{name:'Nature',exact:true}).click();
  await expect(page.locator('.leaflet-marker-icon')).toHaveCount(2);
  await page.locator('.leaflet-marker-icon[aria-label="Japfü Peak"]').press('Enter');
  await expect(page.getByRole('heading',{name:'Japfü Peak',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Dzükou Valley',exact:true}).last().click();
  await expect(page.getByRole('heading',{name:'Dzükou Valley',exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Destination guide'}).click();
  await expect(page).toHaveURL(/\/discover\/dzukou-valley/);
});
test('small-mobile navigation, theme selector and homepage map',async({page})=>{
  await page.setViewportSize({width:320,height:700});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByText('Skip to main content')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  const toggle=page.getByRole('button',{name:'Open menu'});
  await toggle.click();
  await expect(page.getByRole('navigation',{name:'Main navigation'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await page.getByRole('button',{name:/Village Experiences/}).click();
  await expect(page.locator('.theme-copy')).toContainText('Khonoma');
  await page.getByRole('button',{name:'Open interactive map'}).click();
  await expect(page.getByRole('region',{name:'Interactive OpenStreetMap of Kohima'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await toggle.click();
  await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Discover',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Discover Kohima.'})).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
});

test('core pages pass automated WCAG A and AA checks',async({page})=>{
  const {default:AxeBuilder}=await import('@axe-core/playwright');
  test.setTimeout(45_000);
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const path of ['/','/discover','/discover/dzukou-valley','/culture/hornbill-at-kisama','/map','/visit','/planner','/saved']){
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    if(path==='/map')await expect(page.locator('.leaflet-marker-icon').first()).toBeVisible();
    const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze();
    expect(results.violations.map(({id,nodes})=>({id,targets:nodes.map(n=>n.target)})),path).toEqual([]);
  }
});

test('curated journey previews and saves its route without changing the trip on preview',async({page})=>{
  await page.goto('/experiences#journeys');
  await expect(page.getByRole('heading',{name:'Curated journeys.'})).toBeVisible();
  await expect(page.getByRole('link',{name:'Preview itinerary',exact:false})).toHaveCount(5);
  await page.getByRole('link',{name:'Preview itinerary for Follow the Hills'}).click();
  await expect(page.getByRole('heading',{name:'Follow the Hills',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'My Kohima journey'})).toBeVisible();
  await page.getByRole('button',{name:'Use this itinerary'}).click();
  await expect(page.getByRole('region',{name:'Day 3'}).getByRole('link',{name:'Dzüleke'})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading',{name:'Follow the Hills',exact:true})).toBeVisible();
  await page.getByRole('region',{name:'Day 3'}).getByRole('link',{name:'Dzüleke'}).click();
  await expect(page.getByRole('heading',{name:'Dzüleke',level:1})).toBeVisible();
});

test('brand typography and link from the guide to the cinematic journey',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await expect(page.locator('.brand img')).toBeVisible();
  await expect(page.locator('.intro h2')).toHaveCSS('font-family', /Outfit Variable/);
  await page.getByRole('link',{name:'Enter the cinematic journey'}).click();
  await expect(page).toHaveURL(/\/journey\/$/);
  await expect(page.getByRole('button',{name:'Enter',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Enter',exact:true}).click();
  await expect(page.getByRole('button',{name:'The People, Connection, Living Culture'})).toBeVisible();
  await page.getByRole('button',{name:'The People, Connection, Living Culture'}).click();
  await expect(page.getByRole('heading',{name:'The People'})).toHaveCSS('font-family', /Outfit Variable/);
  await page.getByRole('link',{name:'Visitor guide',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Beyond the Hills.',exact:true})).toBeVisible();
});
