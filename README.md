# USAspending Website

[![Pull Request Checks](https://github.com/fedspendingtransparency/usaspending-website/actions/workflows/pull-request-checks.yaml/badge.svg?branch=staging)](https://github.com/fedspendingtransparency/usaspending-website/actions/workflows/pull-request-checks.yaml)
[![Test Coverage](https://codeclimate.com/github/fedspendingtransparency/usaspending-website/badges/coverage.svg)](https://codeclimate.com/github/fedspendingtransparency/usaspending-website/coverage)

[The USAspending website](https://www.usaspending.gov/) is the public-facing site offering information on Government spending for the United States. It utilizes the [Data Transparency User Interface Library](https://github.com/fedspendingtransparency/data-transparency-ui).

## Storybook Documentation 
https://fedspendingtransparency.github.io/usaspending-website/docs/?path=/docs

## Development Set Up
- To contribute to frontend development, follow _Install and Configure_ below. 
- To simply run the USAspending website locally, jump to _Build and Run with Docker_ below.

_Assumptions_:

* You're able to install software on your machine.
* You have git installed on your machine and are able to clone code repositories from GitHub. If this isn't the case, the easiest way to get started is to install [GitHub Desktop](https://desktop.github.com/ "GitHub desktop"), available for Windows or Mac.
* You're familiar with opening a terminal on your machine and using the command line as needed.

### Install and Configure
_Get the code and install the runtime and dependencies_

1. From the command line, clone the USAspending website repository from GitHub to your local machine, and get into the root directory:
    ```shell
    $ git clone https://github.com/fedspendingtransparency/usaspending-website
    $ cd usaspending-website
    ```
1. Download [Node Version Manager (`nvm`)](https://github.com/nvm-sh/nvm) and install **Node.js `24.18.1`**
    ```shell
    $ nvm install 24.18.1
    ```
1. Set Node Package Manager (`npm`) CLI to version `10.8.3`.
    ```shell
    $ npm i -g npm@10.8.3
    ```
1. Perform an install to get an exact dependency tree:
    ```shell
    $ npm ci --legacy-peer-deps
    ```
1. Run the site in a local dev server:
    ```shell
    $ npm start
    ```

### Configuration
_Alter configuration to non-default values by changing environment variable values._

Our site makes use of certain environment variables. Defaults are provided, but can be overridden by `export` of new values in your local shell. These are the important ones:

| ENV VAR           | DEFAULT VALUE (if not set)       | PURPOSE 
|-------------------|----------------------------------|-----------------------------------------------------|
| `ENV`             | prod                             | Determine bundling optimizations and feature flags  | 
| `USASPENDING_API` | https://api.usaspending.gov/api/ | API URL to get backend data                         |
| `MAPBOX_TOKEN`    | ''                               | Product key for use of MapBox features              |
| `GA_TRACKING_ID`  | ''                               | Google Analytics key for anonymously tracking usage |

### Scripts
_Custom and life-cycle scripts to execute, as defined under the `scripts` property in `package.json`_

| Script       | Output                                                      |
|--------------|-------------------------------------------------------------|
| `npm start`  | dev server with hot reloading                               |
| `npm prod`   | generates static assets w/ production optimization          |
| `npm dev`    | generates static assets w/ development optimization         |
| `npm lint`   | executes linter                                             |
| `npm test`   | executes unit tests                                         |
| `npm sass`   | dev server w/ scss source maps                              |
| `npm auditLintTest` | executes auditing, linting, and testing                            |
| `npm ci`     | clean existing Node dependencies and install dependencies   |
| `npm run build-storybook`     | builds storybook files                         |
| `npm run storybook`     | starts storybook server so you can interact with stories   |

### Build and Run with Docker
Docker can be used to build static site artifacts and/or run the site locally. Ensure your environment variables are configured and use this "one-liner" (or decompose and run each `docker` command separately):

```bash
docker build -t usaspending-website . && \
docker run --rm -v $(pwd)/public:/node-workspace/public \
  -e ENV \
  -e USASPENDING_API \
  -e MAPBOX_TOKEN \
  -e GA_TRACKING_ID \
  usaspending-website npm run ${ENV} && \
docker run --rm -v $(pwd)/public:/usr/share/nginx/html:ro -p 8020:80 nginx:1.18
```

_The first two steps can take 5+ minutes each, so this could be a total of ~10 minutes before ready._

What this does:
1. Ensure your `usaspending-website` Docker image has the latest dependencies:
1. Generate and bundle static artifacts and output to `./public`
1. Mount the static artifacts to a running container of an nginx image and host at port `8020`


You should see console logs, and the app should now be running at `http://localhost:8020`.

#### Pre-compressed assets
A production build (`npm run prod`) also writes a gzip copy next to every JS, CSS, JSON, SVG and HTML file larger than 1 KB (`app.js` -> `app.js.gz`), via `compression-webpack-plugin` in `webpack/webpack.prod.config.js`. The uncompressed originals are kept, so nothing changes for a server that ignores the `.gz` files. To have nginx send the pre-compressed files instead of compressing on every request, enable it in the server or location block:

```nginx
gzip_static on;
```

The `nginx:1.18` container in the command above uses nginx's default config and does not enable this.

### Troubleshooting
Common build issues
1. Webpack cannot be found:
    `npm i -g webpack`
1. npm install finishes with vulnerabilities:
    `npx force-resolutions` then `npm install`
   If there are still vulnerabilities after this, they may be newly discovered and we may have to update versions of packages, discuss with the team before doing so

