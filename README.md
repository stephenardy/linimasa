# Linimasa

See where you have been on a map, for any dates you choose. Linimasa reads the timeline you
export from Google Maps and shows your places and routes, with their dates. The name is
Indonesian for "timeline".

Everything runs in your browser. Your file is never uploaded or stored.

## Features

- Filter by any range of dates, or jump straight to a year or a trip
- See places labelled with the dates you visited them
- See routes coloured by how you travelled: motorcycle, car and transit, foot and bike, or flight
- Play your travels as an animation, with a character that follows each route
- Browse a day-by-day list next to the map
- Switch between a colourful map and a plain one

## Get your timeline file

On an Android phone, open **Settings → Location → Location services → Timeline** and choose
**Export Timeline data**. Then copy the saved JSON file to your computer.

The menu names can differ between phones.

## Run the app

You need [Node.js](https://nodejs.org) 22.12 or newer.

```sh
npm install
npm run dev
```

Open the address shown in the terminal, usually <http://localhost:5173>.

## Use the app

1. Click **Open timeline file** and choose your JSON file, or drop it onto the page.
2. Choose your dates. Drag the ends of the slider, drag its middle to move the whole period, click
   a year, or type exact dates.
3. Click a place on the map, or an entry in the list, to see its details.
4. Press **Play** to watch the period unfold. **Follow** keeps the map on the character. Drag or
   zoom the map to look around freely.

The file is not remembered, so you open it again after reloading the page.

## Good to know

- The export has no place names. Only Home and Work are named; other places link to Google Maps.
- Some routes look like straight lines because the export holds only a few points for them.
- Map images come from OpenFreeMap, which can see which areas of the map you view, but not your
  timeline.

## Credits

Maps by [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://openmaptiles.org), with
data from [OpenStreetMap](https://www.openstreetmap.org/copyright). Drawn with
[MapLibre](https://maplibre.org).
