// Made by scripts/make-layout-examples.mjs from the fictional sample practice.
// Do not edit by hand: run the script again when a layout changes.
// y is where each numbered label sits, as a percent of the page's height.

export interface ExamplePin { n: number; title: string; text: string; y: number }

// Changes on every run, so browsers load the new pictures instead of old copies.
export const LAYOUT_EXAMPLES_VERSION = 'my68p87y';

export const LAYOUT_EXAMPLES: Record<string, { height: number; pins: ExamplePin[] }> = {
  "calm": {
    "height": 2979,
    "pins": [
      {
        "n": 1,
        "title": "Top of page: photo beside the words",
        "text": "The headline, one line under it and the one main button.",
        "y": 1
      },
      {
        "n": 2,
        "title": "Quick facts",
        "text": "Two to four short facts right under the top, like price and online sessions.",
        "y": 15
      },
      {
        "n": 3,
        "title": "A list shown as rows",
        "text": "Lines a visitor can skim, like the signs they may notice.",
        "y": 16.9
      },
      {
        "n": 4,
        "title": "Headings beside their words",
        "text": "Each text section lines up: heading on the left, words on the right.",
        "y": 26.4
      },
      {
        "n": 5,
        "title": "How you help, in rows",
        "text": "Each step on its own line, lined up with the sections above.",
        "y": 29.5
      },
      {
        "n": 6,
        "title": "Your counselors",
        "text": "Photos and a line about each counselor, linking to their page.",
        "y": 38.7
      },
      {
        "n": 7,
        "title": "What to expect, beside the price",
        "text": "The first session and the cost, side by side.",
        "y": 50.8
      },
      {
        "n": 8,
        "title": "Questions",
        "text": "Real questions with short answers. Google and AI assistants read these.",
        "y": 60.9
      },
      {
        "n": 9,
        "title": "Request form",
        "text": "Every button on the page scrolls here.",
        "y": 66.8
      }
    ]
  },
  "warm": {
    "height": 3078,
    "pins": [
      {
        "n": 1,
        "title": "Top of page: faces of your counselors",
        "text": "The headline, one line under it and the one main button.",
        "y": 1
      },
      {
        "n": 2,
        "title": "Quick facts",
        "text": "Two to four short facts right under the top, like price and online sessions.",
        "y": 11.8
      },
      {
        "n": 3,
        "title": "A list shown as cards",
        "text": "Lines a visitor can skim, like the signs they may notice.",
        "y": 13.6
      },
      {
        "n": 4,
        "title": "A centered statement",
        "text": "One short section set in the middle, on a soft color band.",
        "y": 23
      },
      {
        "n": 5,
        "title": "How you help, as numbered cards",
        "text": "Each step in its own card, side by side.",
        "y": 31
      },
      {
        "n": 6,
        "title": "Your counselors",
        "text": "Photos and a line about each counselor, linking to their page.",
        "y": 40.7
      },
      {
        "n": 7,
        "title": "What to expect, beside the price",
        "text": "The first session and the cost, side by side.",
        "y": 52.3
      },
      {
        "n": 8,
        "title": "Questions",
        "text": "Real questions with short answers. Google and AI assistants read these.",
        "y": 62.2
      },
      {
        "n": 9,
        "title": "Request form",
        "text": "Every button on the page scrolls here.",
        "y": 67.9
      }
    ]
  },
  "direct": {
    "height": 2755,
    "pins": [
      {
        "n": 1,
        "title": "Top of page: form beside the words",
        "text": "The headline, one line under it and the one main button.",
        "y": 1.1
      },
      {
        "n": 2,
        "title": "Quick facts",
        "text": "Two to four short facts right under the top, like price and online sessions.",
        "y": 20.9
      },
      {
        "n": 3,
        "title": "A list shown as rows",
        "text": "Lines a visitor can skim, like the signs they may notice.",
        "y": 22.9
      },
      {
        "n": 4,
        "title": "One reading column",
        "text": "Each heading sits above its words. Quick to read straight down.",
        "y": 31.6
      },
      {
        "n": 5,
        "title": "How you help, in the same column",
        "text": "Smaller headings, so it reads as one section.",
        "y": 37.1
      },
      {
        "n": 6,
        "title": "Your counselors",
        "text": "Photos and a line about each counselor, linking to their page.",
        "y": 44.8
      },
      {
        "n": 7,
        "title": "What to expect, beside the price",
        "text": "The first session and the cost, side by side.",
        "y": 57
      },
      {
        "n": 8,
        "title": "Questions",
        "text": "Real questions with short answers. Google and AI assistants read these.",
        "y": 67.2
      },
      {
        "n": 9,
        "title": "Closing button",
        "text": "The form is already at the top, so the page ends with one more button.",
        "y": 72.8
      }
    ]
  }
};
