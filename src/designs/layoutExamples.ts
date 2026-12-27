// Made by scripts/make-layout-examples.mjs from the fictional sample practice.
// Do not edit by hand: run the script again when a layout changes.
// y is where each numbered label sits, as a percent of the page's height.

export interface ExamplePin { n: number; title: string; text: string; y: number }

// Changes on every run, so browsers load the new pictures instead of old copies.
export const LAYOUT_EXAMPLES_VERSION = 'my67ec3g';

export const LAYOUT_EXAMPLES: Record<string, { height: number; pins: ExamplePin[] }> = {
  "calm": {
    "height": 3074,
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
        "y": 14.6
      },
      {
        "n": 3,
        "title": "A list shown as rows",
        "text": "Lines a visitor can skim, like the signs they may notice.",
        "y": 16.4
      },
      {
        "n": 4,
        "title": "Sections take turns left and right",
        "text": "A heading on one side, the words on the other, then the other way round.",
        "y": 25.5
      },
      {
        "n": 5,
        "title": "Your counselors",
        "text": "Photos and a line about each counselor, linking to their page.",
        "y": 38.6
      },
      {
        "n": 6,
        "title": "What to expect, beside the price",
        "text": "The first session and the cost, side by side.",
        "y": 52.3
      },
      {
        "n": 7,
        "title": "Questions",
        "text": "Real questions with short answers. Google and AI assistants read these.",
        "y": 62.1
      },
      {
        "n": 8,
        "title": "Request form",
        "text": "Every button on the page scrolls here.",
        "y": 67.8
      }
    ]
  },
  "warm": {
    "height": 3026,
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
        "y": 11.6
      },
      {
        "n": 3,
        "title": "A list shown as cards",
        "text": "Lines a visitor can skim, like the signs they may notice.",
        "y": 13.5
      },
      {
        "n": 4,
        "title": "Sections take turns left and right",
        "text": "A heading on one side, the words on the other, then the other way round.",
        "y": 23.1
      },
      {
        "n": 5,
        "title": "Your counselors",
        "text": "Photos and a line about each counselor, linking to their page.",
        "y": 37.6
      },
      {
        "n": 6,
        "title": "What to expect, beside the price",
        "text": "The first session and the cost, side by side.",
        "y": 51.5
      },
      {
        "n": 7,
        "title": "Questions",
        "text": "Real questions with short answers. Google and AI assistants read these.",
        "y": 61.6
      },
      {
        "n": 8,
        "title": "Request form",
        "text": "Every button on the page scrolls here.",
        "y": 67.4
      }
    ]
  },
  "direct": {
    "height": 2828,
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
        "y": 18.8
      },
      {
        "n": 3,
        "title": "A list shown as rows",
        "text": "Lines a visitor can skim, like the signs they may notice.",
        "y": 20.8
      },
      {
        "n": 4,
        "title": "Sections stack one above the other",
        "text": "Each heading sits above its words. Quicker to read straight down.",
        "y": 29.3
      },
      {
        "n": 5,
        "title": "Your counselors",
        "text": "Photos and a line about each counselor, linking to their page.",
        "y": 44
      },
      {
        "n": 6,
        "title": "What to expect, beside the price",
        "text": "The first session and the cost, side by side.",
        "y": 58.1
      },
      {
        "n": 7,
        "title": "Questions",
        "text": "Real questions with short answers. Google and AI assistants read these.",
        "y": 68
      },
      {
        "n": 8,
        "title": "Closing button",
        "text": "The form is already at the top, so the page ends with one more button.",
        "y": 73.5
      }
    ]
  }
};
