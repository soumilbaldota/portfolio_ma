[Watch the Zoomferous demo video on YouTube](https://www.youtube.com/watch?v=_3xY4cEWazU)

It was peak lockdown in 2020/21, and I was officially a freshman in college. At the time, that meant staring at a Zoom grid from my bedroom and pretending my Wi-Fi was stable.

Honestly, I didn't have much going on in terms of coursework. When everything moves online, you end up with a lot of free time and not much to do with it.

The one thing that *did* feel real was the **RUDRA Mars Rover** team. That's where I met **Adarsh** and **Gaurang**. We had all pledged together to make it onto the team, which bonded us fast in that typical college way where you're a little sleep-deprived and willing to say yes to most ideas at 11 PM.

So when an online **Ideathon** popped up, we signed up before we even knew what we were building. That's also where we met **Sanjeeban Parasar** (online, since nobody met in person back then). Four students, four different bedrooms, one call: *"Okay, what are we actually pitching?"*

---

## The Problem Sitting Right Down the Hall

Everyone else at lockdown hackathons was pitching the same three things: a COVID tracker, a "reimagined Zoom clone," or a mental-health chatbot powered by vibes.

We didn't have a grand vision. We were mostly bouncing half-baked ideas off each other until **Gaurang** mentioned his mom.

Gaurang's mom is a **school teacher**. Like millions of teachers overnight, she suddenly had to run her classes from home without a Wacom tablet, an iPad and stylus, or an overhead document camera.

What she *did* have was what every teacher already knows how to use: a **chalkboard**, a **notebook**, a **pen**, and a **laptop**.

Try watching someone explain math on Zoom by holding a notebook up to a grainy 720p webcam. It's sideways, it's washed out by the ceiling fan light, the teacher's shadow eats half the equation, and students spend the entire lecture squinting like they're decoding a ransom note.

That was our spark. Maybe teachers didn't need to buy expensive hardware. Maybe we just needed to fix what the webcam was already seeing.

---

## The Idea: Turning a Webcam Into a Document Camera

What we landed on was simple, practical, and built around hardware teachers already owned:

> **Tilt the laptop screen downward toward a notebook, start writing, and let the software turn that angled camera feed into a clean, readable digital board.**

No stylus. No graphic tablet. No new gadgets to buy during a pandemic.

Framing the problem that way turned it into a neat **computer vision** pipeline. A tilted laptop webcam pointing at paper or a chalkboard brings a lot of annoying edge cases at once: perspective distortion, uneven room lighting, hand shadows, and low ink contrast. We chained image-processing filters to handle each one in real time:

- **Perspective correction** to warp the angled camera view back into a flat, top-down page.
- **Illumination normalization & adaptive thresholding** to separate dark ink (or chalk) cleanly from uneven shadows and glare, rather than relying on a brittle global brightness cutoff.
- **Contrast & sharpening tuned for live video** so strokes stay readable even under ordinary room lighting. No more students squinting at a muddy gray screen and asking, *"Ma'am, is that a 3 or an 8?"*

We didn't need a massive neural network or a GPU farm to solve it. Choosing deterministic, lightweight CV filters kept latency low enough to run smoothly on an everyday student or teacher laptop while directly solving a real classroom bottleneck.

---

## Wait, We Won?

Somewhere between caffeine, arguing over slides on Google Meet, and aggressively tilting our own laptops to test angles while pretending our messy handwriting looked "educational," we actually pulled the whole pitch together.

We presented it simply: not as a flashy demo full of buzzwords, but as a practical answer to a problem teachers were dealing with every morning during lockdown.

And then the results came out.

**First place.**

Four first-year students who had hopped on a call with a rough idea, three of us bound together by Mars rover pledges and one teammate we'd just met online, walked away with the win. We celebrated the only way 2020/21 allowed: yelling into our microphones, spamming the group chat, and **splitting the prize money four ways**.

---

## Looking Back

I've built bigger and more complex things since then, but that Ideathon is still hard to beat.

What stuck with me wasn't the prize money. It was how natural the process was: we didn't start with a cool algorithm and go looking for a problem. We started with Gaurang's mom trying to teach with a chalkboard and a laptop, and worked backward using the simplest tools that actually worked.

And honestly? Using classic CV math to turn an ordinary laptop camera into a classroom tool is still one of the cleanest engineering decisions I've been part of.
