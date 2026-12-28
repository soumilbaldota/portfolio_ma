One day my professor asked me: *"I'm thinking of buying a Mahindra car, what do you think of those cars?"*

I had never driven a car before, and I didn't even have a driving license. So I gave the only honest answer I had:

**"I don't know, but I can find out."**

I hopped on my computer, found two Indian car review websites where real owners post reviews, **CarDekho** and **CarWale**, and thought: *this is gold data, let me analyze it.*

---

## Step 1: Getting the Data (Scraping With Scrapy)

There wasn't a neat CSV waiting for me, so I built a **Scrapy** spider ([cardekho_scraper.py](MahindraMRV/cardekho_scraper.py)) using `CrawlerProcess` and **XPath** selectors.

The setup was straightforward:
- Define a list of Mahindra models paired with their review page counts, from **3 pages** for newer models like *XUV400 EV* and *Bolero Neo*, up to **74 pages** for *XUV300*.
- Generate every paginated URL with a single list comprehension.
- Spoof a browser `USER_AGENT` so pages would actually serve the HTML.
- Extract the review text and count the filled star icons (`"full-fill"`) for each review.
- Dump each model straight into a JSON file grouped by star rating (`0`–`5`).

Across both sites, I ended up with **6,361 reviews**:
- **CarDekho:** 4,961 reviews across 11 models (all non-empty)
- **CarWale:** 1,400 reviews across 12 model files (**135 blank text entries**, leaving **6,226** non-empty reviews for NLP)

---

## Step 2: Why I Picked VADER

Once I had thousands of owner reviews sitting in JSON files, I needed a sentiment analyzer. I picked **VADER** (Valence Aware Dictionary and sEntiment Reasoner) for three simple reasons:

1. **No labeled dataset needed.** Training a classifier or fine-tuning a transformer needs thousands of hand-labeled car reviews. VADER ships with a human-curated lexicon ready to use out of the box.
2. **Built for messy, informal text.** Real owner reviews are full of casual phrasing, exclamation marks, ALL CAPS, and negations like *"not comfortable"* or *"a big no"*. VADER specifically accounts for punctuation, capitalization, intensifiers, and negation rules.
3. **Fast and transparent.** It scores all 6,226 reviews in under a second on a regular laptop with zero GPU, and you can trace every score straight back to the words inside the review.

---

## Step 3: Why Analyze Data This Way (Instead of Just Checking Star Averages)?

On paper, the star ratings already looked good: **4.46 / 5** on CarDekho and **4.33 / 5** on CarWale (**4.43 / 5** overall).

So why bother scraping the text and running VADER at all?

- **Averages hide *why*.** A 4.4 average doesn't tell you whether owners love the engine and tolerate bad service centers, or love the mileage and hate the suspension. Tagging reviews by topic alongside sentiment shows where the praise and complaints actually live.
- **Text cross-checks the stars.** Running VADER caught **94 out of 3,139** five-star CarDekho reviews scoring *negative* (3.0%) vs. **10 out of 788** on CarWale (1.3%), reviews where the text and star rating don't line up:
  > *"Mahindra XUV300 is the worst car in its segment, buying it is a disappointment. Pros: looks, fuel economy Cons: cheap quality, a big no for off-roading..."* (`compound = -0.863`, scraped as **5★**)
- **It also caught a preprocessing mistake of my own.** In the original Streamlit `app.py`, I ran `re.sub("[^a-zA-Z]", " ", text).lower()` before passing text to VADER, which wiped out the exact punctuation and capitalization heuristics VADER relies on, and compared `pos > neg` instead of the standard `compound >= 0.05` / `<= -0.05` thresholds. That changed **108 review labels** across the dataset.

---

## Step 4: What the Reviews Actually Say

Across the **6,226** non-empty reviews:
- **Positive:** 5,712 (**91.7%**)
- **Neutral:** 125 (**2.0%**)
- **Negative:** 389 (**6.2%**)
- **Average compound score:** **+0.72**

Among the bigger models:
- **XUV300** (2,137 CarDekho + 683 CarWale) had the largest volume and consistently strong ratings (**4.55★** / **4.39★**).
- **Scorpio** (1,328 CarDekho + 83 CarWale) scored strongly on CarDekho (**4.50★**, `+0.74` compound), though lower on CarWale's smaller sample (`+0.60` compound).
- **Thar** (353 CarDekho + 134 CarWale) showed a classic trade-off: **4.01★** on CarDekho vs. **4.52★** on CarWale, owners love the road presence and off-road power, while complaining about comfort for daily use.
- **KUV100 NXT** (182 CarDekho + 174 CarWale) had the lowest CarWale average (**3.78★**, `+0.58` compound) and the highest share of negative reviews there (29 out of 163 non-empty).

---

## Looking Back

Replacing the old bulky Streamlit app with a single self-contained HTML report ([MahindraMRV/index.html](/reports/mahindra.html)) makes the whole story way easier to read and explore, no Python environment or Streamlit Cloud debugging needed.

I still didn't have a driving license when I answered my professor, so I couldn't talk about clutch feel or blind spots. What I *could* give him was an honest, grounded summary built from thousands of real owners, plus a good reminder that reading the text always beats staring at a single star average.
