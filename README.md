

# Walltaker-for-WallpaperEngine

A wallpaper for Wallpaper Engine that shows an e621 post from your Walltaker link as your background.
<br>
You need a link-id from <https://www.walltaker.com/> for this wallpaper to work.<br>
<br>

### **Note!** When Walltaker pauses the background, you will be shown as offline on Walltaker.<br>

to prevent that deactivate all pause options in WE settings. (settings > performance > playback)<br>
<br>
You have too much money, or just want to tip me a coffee:

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/lyrcaon)

# Installation
[![Download Latest Version](https://img.shields.io/github/v/release/Lycraon/Walltaker-for-WallpaperEngine?style=for-the-badge&label=Download%20Latest)](https://github.com/Lycraon/Walltaker-for-WallpaperEngine/releases/latest)
[![Download Latest Preview](https://img.shields.io/github/v/release/Lycraon/Walltaker-for-WallpaperEngine?include_prereleases&style=for-the-badge&label=Download%20Preview)](https://github.com/Lycraon/Walltaker-for-WallpaperEngine/releases)
<!--a href="https://github.com/Lycraon/Walltaker-for-WallpaperEngine/releases">
  <img src="https://img.shields.io/badge/Download-Preview-7c3aed?style=for-the-badge">
</a-->

- Download SourceCode.zip
- Put "Walltaker-for-WallpaperEngine" folder in [WallpaperEngine Path*]\projects\myprojects

\_\* This is the path where your Wallpaper Engine projects are located.
usually something like:  C:\SteamLibrary\steamapps\common\wallpaper_engine\projects\myprojects

# Features

### Version 3 UI Overhaul

Version 3 introduces a complete overhaul of the user interface, featuring new fancy icons and an overall improved user experience. The updated design ensures better usability and a more modern look, making it easier to navigate and interact with the wallpaper settings.

### Custom Areas

You can choose between 6 positions for elements such as:

#### Setter Informations

Show Information about the Setter of your current wallpaper, like online status, friend status, links and last responses to links wallpapers <br>
![image](https://github.com/user-attachments/assets/85c198d8-80ed-4f97-9feb-0a4b224032cd)
![image](https://github.com/user-attachments/assets/341807fe-f5da-4512-9c6a-d0cbff6f0a40)

**note:** From version 3.0 onwards, the links can be expanded by clicking on the area displaying the link data.

### Quick reactions (+ link response)

Set quick reactions to your wallpaper and see the current reaction <br>

 ![image](https://github.com/user-attachments/assets/04c32cb3-f47b-4fb3-b3af-1c3c9ea7fc26)


### Videos & Gifs

GIFs are supported since v0.0.1 <br>  
Videos are supported for common image/video formats, including WebM and MP4. since v1.0.0

### Walltaker API

#### Custom and preset Reaction Texts

You can now choose what text is used for the reaction you set.
There are some preset Text, but you can set 6 custom ones.
<img width=250 src="https://user-images.githubusercontent.com/80824508/171394562-64a5f6c0-487d-4fb0-ab3b-95c9d46609a9.gif">

#### personal information
the walltaker api also makes it possible to see if you are friends with your setter and other information specific to your account

### e6 API Integration

With the new e6 API feature, you can now check if you have favorited your current wallpaper. If it is not already favorited, you can easily do so by pressing the star button. 

![image](https://github.com/user-attachments/assets/80dc0920-8718-49a2-abd6-c31e0d60c253)
![image](https://github.com/user-attachments/assets/fe20dc1e-670f-443f-a251-c3105af97e91)

**Note:** This feature requires your e6 API key to function properly.<br> Ensure you have provided your e6 username and API key in the settings to enable this functionality.

# Settings

### "Walltaker link ID"

This Option is required for the Wallpaper to work it defines the link from witch the Wallpaper gets the posts

### "Walltaker server URL"

The Walltaker instance the wallpaper connects to.

Default: `https://www.walltaker.com`

### "Media Proxy URL"
Optional settings-file override for a Walltaker media proxy.
Leave this empty to use the configured Walltaker server URL.

### "api_key"

!needed for some of the features! <br>
Get the api_key from your profile page on walltaker

needed for:

- quick reactions
- setter friend status

### "default video volume"

Setting for the default volume of videos.
This settings only changes the initial volume of the videos when loaded in.
If you wan't to change the current videos volume
use the UI that should apear when hovering over the video.
The volume option should be a speaker in the bottom right corner of the video

1 = 100%, 0 = 0% = mute

### "Image Fit"

Select the image fit/scaling you want to apply to your background

- contain: scales image to fit inside bounds while maintaining proportions
- fill: streches image to bounds
- cover: zooms in until images covers whole canvas area
- scale-down: automatic chooses between none and contain to get best result
- none: applies no fit image uses default fit (normally show image 1:1)
  unti: fit-mode as string

### "Background Color"

Changes the color of the background<br>
unit: rgb

### "Text Color"

Changes the color of the text on the Wallpaper
unit: rgb

### "Font Size"

Change the size of the texts/UI

### "Scroll Speed"

How fast the raction drop-down will scroll when you hover over the arrow fields

### "Video Controls"

Change the UI/Controls of videos

- Full UI: Full UI functions
- No UI: No UI, but still pauses/plays when clicked on (This means you can't change volume on the go anymore or skip)
- None: No controls at all. (This means you can't pause the videos anymore.)

### "Loop Video"

Loop videos
If deactivated videos will pause when it reached the end

### "Autoplay Video"

Automatically play video on load of wallpaper

### "Set by"

change where Set by is shown

### "Load setter data"

Check this if you wan't to get more infos of the setter, like online status.<br>
Uncheck this if the wallpaper uses too much RAM or you have performance issues.

### "Setter Infos"

Where to show additional info about setter

### "Quick reactions"

Where to show the quick reactions buttons and your current link reaction

### "Zoom width/height"

Zooms the image/video in and out <br>
100% means 100% of width/height of Desktop <br>
note that if Image fit is not fill the image will apply scale of fit using zoom as upper bound <br>
unit: %

### "Pos x/y"

Changes the absolute position of image/video (uses top left corner) <br>
shifts image by selected pixels in x(vertical) and y(horizontal) position <br>
unit: px

## Reaction dropdown / Reaction preset packs

Tick the boxes whose presets you want to use.<br>

### Custom Reactions

If Custom Reactions is ticked you get 6 Textboxes in wich you can put whatever text you want.<br>
Custom Reactions will show up as first entries of the dropdown .

### "e6 username"
Set your e6 username to enable additional features and personalization.<br>
unit: string

### "e6 api key"

Provide your e6 API key to authenticate and access advanced features.<br>
unit: string
