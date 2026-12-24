type ToolGuide = {
  title: string;
  description: string;
  sections: [string, string][];
};

export const toolGuides = new Map<string, ToolGuide>([
  ["tour-and-travel-wordpress-theme", {
    title: "Travel Agency WordPress Theme",
    description: "Review the Dream Wonder Holidays WordPress theme, child theme and travel manager files before downloading the travel agency bundle.",
    sections: [
      ["Identify the files", "The Dream Wonder Holidays download groups the main WordPress theme, the child theme and the travel manager in one release. The list above shows the individual filenames. The number next to the download button identifies the bundle as a whole. Each component can have its own version number, so compare filenames when you need to identify which part of the site changed."],
      ["Prepare a test copy", "Save the current site files and database before changing an existing site. Use a staging copy to check the release. Choose Download All, enter the supplied password and save the download to a fresh folder. Open the protected archive with an AES-compatible ZIP extractor and use the same password. Open the bundle.zip file inside to find the separate component archives. Keep them separate so you can identify which file belongs to each step."],
      ["Review the travel pages", "After following the setup instructions for your release, check a sample itinerary with a long destination name, several days of activities and photographs of different sizes. Compare the tour listing with its detail page on a phone. Follow the enquiry link and check that the selected trip is clear. Before moving changes to the live site, check any custom styles in the child theme and confirm that existing menus, images and contact links still work."],
    ],
  }],
  ["winturbo-optimizer-customer", {
    title: "WinTurbo Optimizer Customer Download",
    description: "Get the WinTurbo Optimizer customer ZIP, compare the release details and troubleshoot password or extraction problems on Windows.",
    sections: [
      ["Check your release", "This page is for the customer edition of WinTurbo Optimizer. Compare the filename above with the package you were expecting. If you have an older copy in your Downloads folder, create a separate folder for this release before saving it. Keeping each version apart makes it easier to tell which copy you opened when you need support."],
      ["Extract the archive", "Choose Download All and enter the password shared with you for WinTurbo. When the browser finishes, open the saved file with a ZIP extractor that supports AES encryption. Enter the same password at the extraction prompt. Select an empty destination and wait for extraction to finish. Open the resulting package.zip to see the original contents. If Windows adds a number to a duplicate download, use the file’s location and download time to identify the latest copy."],
      ["Before using the files", "Read any release notes supplied with your copy and check that your Windows version is supported. If you are unsure which edition you received or Windows displays an unexpected warning, stop and check with the sender before opening the program. For help, record the bundle version, your Windows edition and the full error text. Mention whether the problem occurred while downloading, extracting or opening the file. You can send those details through the contact form without sharing the password."],
    ],
  }],
]);
