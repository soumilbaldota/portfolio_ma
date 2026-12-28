import fs from "fs";
import path from "path";

export interface BlogMeta {
  slug: string;
  title: string;
  date: string;
  file: string;
  reportHref?: string;
  reportLabel?: string;
  videoUrl?: string;
}

export const blogs: BlogMeta[] = [
  {
    slug: "your-gpu-is-lying-to-you",
    title: "Your GPU Is Lying to You",
    date: "Dec 17, 2026",
    file: "your-gpu-is-lying-to-you.md",
  },
  {
    slug: "making-tpus-go-brrr",
    title: "Making TPUs Go Brrr",
    date: "Dec 14, 2026",
    file: "making-tpus-go-brrr.md",
  },
  {
    slug: "forking-a-secret-without-reading-it",
    title: "Forking a Secret Without Reading It",
    date: "Aug 30, 2026",
    file: "forking-a-secret-without-reading-it.md",
    reportHref: "/reports/rcsm-realm-fork.html",
    reportLabel: "Architecture & Sequence Diagrams",
  },
  {
    slug: "simamba",
    title: "I Tried Putting Simpson's Rule Inside Mamba. It Didn't Beat Trapezoid.",
    date: "May 10, 2026",
    file: "simamba.md",
  },
  {
    slug: "container-forking-in-the-kernel",
    title: "Container Forking in the Kernel",
    date: "May 1, 2026",
    file: "container-forking-in-the-kernel.md",
  },
  {
    slug: "should-my-professor-buy-this-indian-car",
    title: "Should My Professor Buy This Indian Car?",
    date: "Nov 23, 2024",
    file: "should-my-professor-buy-this-indian-car.md",
    reportHref: "/reports/mahindra.html",
    reportLabel: "Interactive SUV Sentiment Heatmap",
  },
  {
    slug: "plant-seedling-cnn",
    title: "I Removed a Layer From My CNN. It Got 35% Bigger.",
    date: "Feb 10, 2023",
    file: "plant-seedling-cnn.md",
    reportHref: "/reports/plant-seedling.html",
    reportLabel: "Interactive CNN Architecture & Curves",
  },
  {
    slug: "dental-data-analysis",
    title: "82k Dentist Visits, Brush Your Molars, Duh!",
    date: "Oct 12, 2022",
    file: "dental-data-analysis.md",
    reportHref: "/reports/dental.html",
    reportLabel: "Interactive Tooth Heatmap & Charts",
  },
  {
    slug: "training-eyes-of-a-rover",
    title: "Training Eyes of a Rover",
    date: "Dec 5, 2021",
    file: "training-eyes-of-a-rover.md",
  },
  {
    slug: "zoomferous",
    title: "We Tilted a Laptop at a Notebook and Won First Place",
    date: "Jul 17, 2021",
    file: "zoomferous.md",
    videoUrl:
      "https://user-images.githubusercontent.com/66778010/123508551-bd530700-d68d-11eb-9e78-20cd865800bc.mp4",
  },
  {
    slug: "fuck-nat-encrypted-ipv6-chat",
    title: "Fuck NAT: Building My Own Encrypted Chat Over IPv6",
    date: "Oct 26, 2020",
    file: "fuck-nat-encrypted-ipv6-chat.md",
  },
];

const BLOG_DIR = path.join(process.cwd(), "content", "blogs");

export function getBlogBySlug(slug: string): BlogMeta | undefined {
  return blogs.find((b) => b.slug === slug);
}

export function readBlogMarkdown(file: string): string {
  return fs.readFileSync(path.join(BLOG_DIR, file), "utf8");
}
