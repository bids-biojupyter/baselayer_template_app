# Baselayer Template App

This template application shows how to leverage Cesium's BaseLayer to
get a batteries-included web application. It includes:

- A Tornado-based Python web application that can be customized to your liking
- WebSockets
- A TypeScript, Redux & React frontend, bundled with rspack
- Process management via supervisord
- Proxy configuration via nginx
- Authentication (currently using Google) via Python Social Auth
- Long-running computation off the request loop, with results pushed over WebSockets

## Customization guide

Clone this repository:

`git clone --recursive https://github.com/cesium-ml/baselayer_template_app`

Initialize the postgres database:

`make db_init`

Start the application with:

`make run`

In another window, run `make log`.

You should now be able to navigate to `http://localhost:5000`.

Run `make help` for descriptions of other Make targets.

## Protein structure viewer

The page at `/structure` (or `/structure?accession=P01116` for a given protein) is a 3Dmol.js viewer that shows the AlphaFold model for a UniProt
accession, coloured by model confidence. The code is in
`static/js/components/StructureViewer.tsx` and `static/js/alphafold.ts`.
To add another page, add a route in `template_app/app_server.py` and a case in `static/js/pages.ts`.

The browser downloads models directly from AlphaFold DB: nothing is cached, the model
version is whatever AlphaFold DB serves that day, and that service sees which proteins are viewed.

## Documentation

Please refer to http://cesium-ml.org/baselayer/
