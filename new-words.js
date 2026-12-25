// Newer words that words.js lacks. To add one, type it anywhere between the
// backquotes, with a space or a new line between words. Use only letters a to z.
var BOGGLE_NEW_WORDS = `
adware airbag airbags app applet applets apps babysat babysit babysits backtalk barbacoa
barista baristas bento bentos bestie besties bicep bitcoin bitcoins bitmap bitmaps bling
blog blogged blogger bloggers blogging blogs brewpub brewpubs bromance bromances burqa
burqas cardio carjack carjacks cashback chatbot chatbots chatroom chatrooms checkbox
checkboxes ciabatta ciabattas clickbait crowdfund crowdfunding crowdfunds crypto cryptos
daycare dongle dongles duh dumpster dumpsters dunno edamame eek email emailed emailing
emails emo emoji emojis emos emoticon emoticons fab fest fests filename filenames firewall
firewalls freeware genomics glam goldmine goldmines gonna google googled googles googling
gotcha goth goths gotta gyoza halal hashtag hashtags heatwave heatwaves hijab hijabs
homepage homepages hotkey hotkeys hottie hotties inbox inboxes inline internet intranet
intranets kinda kombucha landmine landmines lifespan lifespans listeria livestream
livestreams login logins logoff logoffs logon logons logout logouts lunchbox lunchboxes
malware mansplain mansplains mashup mashups meetup meetups mega meh meme memes metadata
mic mics morphed morphing mosh moshed moshes moshing mugshot mugshots netbook netbooks
newbie newbies nucleic offsite online onscreen onsite panini paninis payphone payphones
paywall paywalls petabyte petabytes phish phished phisher phishers phishing photobomb
photobombs plugin plugins podcast podcaster podcasters podcasts popup popups prenup
prenups ramen retweet retweeted retweets ringtone ringtones screenshot screenshots
seahorse seahorses selfie selfies showtime showtimes skincare slideshow slideshows
smartphone smartphones smartwatch smartwatches snazzily sorta soulmate soulmates spam
spammed spammer spammers spamming spams spork sporks spyware sriracha staycation
staycations stent stents stepdad stepdads stepmom stepmoms sudoku sudokus swansong
swansongs tagline taglines taser tasered tasers taskbar taskbars teabag teabags techno
technos terabyte terabytes texted texting toolbar toolbars touchscreen touchscreens
trashcan trashcans treeline treelines twerk twerked twerking twerks unfriend unfriends
username usernames vape vaped vapes vaping versa vlog vlogger vloggers vlogging vlogs
voicemail voicemails wanna wannabe wannabes webcam webcams webcast webcasts webinar
webinars webisode webisodes website websites wiki wikis wingnut wingnuts workflow
workflows worksite worksites zine zines
`.toLowerCase().trim().split(/\s+/);
if (typeof module !== "undefined") module.exports = BOGGLE_NEW_WORDS;
