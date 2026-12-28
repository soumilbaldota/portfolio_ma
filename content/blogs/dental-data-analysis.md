In my sophomore year of college, **Prof. Shobanadevi** shared a dataset with me from **SRM Dental Hospital**. It was the first real project I worked on.

Before that, I had only seen small, clean datasets from class. Opening a real file was a bit of a shock: **32 MB**, **82,832 visits**, **79,729 different patients**, and **37 columns** covering **January 2017 to February 2022**. Five years of real people walking into a hospital.

I didn't know much going in, so I mostly just went through it one piece at a time to see what was actually there.

---

## Step 1: Checking How Clean the Data Was

Before making any charts, we checked how many rows were actually filled in for each column.

oooof that was ugly, we used only non-NaN values to get throught that.

Five columns were completely full: Patient ID, Visit Date, Age (in years), Gender, and a Pre/During/Post COVID tag.

After that, things dropped off quickly:
- **Clinical exam:** 92.1% filled
- **Diagnosis list:** 82.8% filled
- **Doctor's exam notes:** 61.3% filled (32,086 empty)
- **Doctor's diagnosis notes:** 55.3% filled (37,027 empty)
- **Dental history:** 32.7% filled
- **Main complaint:** 24.7% filled
- **Medical history:** 11.9% filled
- **Personal history:** 7.5% filled
- **X-rays:** 5.7% filled
- **Treatment plan:** 4.7% filled
- **Soft tissue:** 0.3% filled (210 rows out of 82,832)

The first thing we learned to ignore was the columns that were barely there. `SoftTissueResult` (0.3%), `AgeDays` (0.1%), and `AgeMonths` (0.4%) didn't have enough data to say much. Also, a lot of "empty" cells weren't even blank, they just had `[]` sitting inside them. Once we skipped those and stuck to the filled-in values, the file got a lot easier to read.

---

## Step 2: Who Was Coming In (and When)

Looking only at the rows we could trust, the basic picture was pretty clear:

- **Average age:** 33.9 years (ranging from babies to 96-year-olds)
- **Largest age group:** 20–39 year olds (**38,603 visits**, almost half the dataset)
- **Gender:** 42,025 men, 31,898 women, 4,735 boys, 4,173 girls, and 1 transgender patient

By year, the COVID drop is hard to miss:

- **2017:** 28,082 visits
- **2018:** 18,279 visits
- **2019:** 16,926 visits
- **2020:** 7,131 visits (down **58%** from 2019)
- **2021:** 10,549 visits
- **Jan–Feb 2022:** 1,865 visits

The lowest month in 2020 was **April 2020**, with just **42 visits** in the whole month.

Something we learned to be careful about here: don't compare two months of 2022 to a full year of 2019, and don't lean on mostly-empty columns like `TreatmentPlan` (4.7%) or `RadioGraphsResult` (5.7%) as if they represent everyone.

---

## Step 3: Common Problems

Across the 68,571 visits with a listed diagnosis, the same problems kept coming up:

- **Cavities:** 47,822 visits
- **Swollen gums:** 33,302 visits
- **Bad gum disease:** 24,345 visits
- **Missing teeth:** 19,975 visits
- **Deep toothache:** 4,136 visits
- **Crooked bite:** 2,955 visits
- **Broken teeth:** 2,723 visits

They often showed up together too. The most common pair was **cavities + swollen gums** (11,066 visits).

This was also where we ran into how messy real hospital text can be, extra spaces, dashes, abbreviations like `DC`, `RCT`, and `RS`, and typos like `"relavant"` or `"lignally"`. We learned to ignore the rows we couldn't parse cleanly instead of guessing and polluting the numbers.

---

## Step 4: How Problems Change With Age

Splitting visits by age group made the trend easy to follow:

- **Kids (0–12):** Cavities (55.6%) and swollen gums (45.2%), very little bad gum disease (2.0%) or missing teeth (0.6%).
- **Teens (13–19):** Peak share for crooked bites (11.0%) and broken teeth (4.8%).
- **Young adults (20–39):** Cavities peak at **61.4%**.
- **Adults (40–59):** Bad gum disease jumps to **48.4%**, and missing teeth to **42.8%**.
- **Seniors (60+):** Bad gum disease (**61.4%**) and missing teeth (**52.6%**) are the main issues.

We also checked visits with **diabetes** and **high blood pressure** listed in their medical history:

- **Diabetes:** 66.0% had bad gum disease, 57.5% had missing teeth.
- **High blood pressure:** 64.1% had bad gum disease, 57.4% had missing teeth.
- **No listed condition:** 31.4% had bad gum disease, 25.4% had missing teeth.

Here we had to ignore the temptation to jump to a simple conclusion. Patients with diabetes and high blood pressure are usually older as well, so age is part of the reason those numbers are higher. It's a clear pattern, just not proof of cause on its own.

---

## Step 5: Mapping It Onto a Mouth

A lot of rows also mentioned specific tooth numbers, so we tried putting those counts directly onto a drawing of a mouth, kind of like a world map heatmap, where darker red just means a tooth shows up more often.

Only **broken teeth** came in a clean, structured list (4,868 visits, 6,732 broken teeth). Everything else had to be pulled from the free-text doctor notes. Still, the pattern lined up with what you'd expect:

- **Broken teeth:** Mostly the **top front teeth**. They sit right in front, so they take the hit first.
- **Cavities, root canals, and leftover roots:** Mostly the **back chewing molars**, which have deeper grooves and are harder to brush well.
- **Loose teeth:** Mostly the **small bottom front teeth**.
- **Stuck / erupting teeth:** Mostly **lower wisdom teeth**.

Comparing **exam notes** (what the dentist saw) to **diagnosis notes** (what got officially named) showed a smaller detail too: front teeth show up more often in quick exam notes, while back molars take over in diagnosis notes.

We also left baby teeth off the main drawing even though they exist in the broken-tooth column, ignoring them there kept the 32 adult teeth easier to read at a glance.

---

## Looking Back

It was a pretty rough first project. Plenty of columns were empty, some choices were just guesswork, and I definitely made beginner mistakes along the way.

Still, it was a good place to start. Going through a real dataset from SRM Dental Hospital taught me how much of the work is just checking what's missing, figuring out what to skip, and keeping the picture honest.

And I do brush my back molars a little more carefully now.
