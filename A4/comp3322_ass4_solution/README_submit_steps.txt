COMP3322 Assignment 4 quick steps

1. Put cities5000.csv into Node-dev/data/db.
2. Open terminal inside the c33322-mongo container.
3. Import data:
   mongoimport -d=Cities -c=cities5000 --type=csv --headerline --file=cities5000.csv
4. Put index.js and package.json into your Express program folder.
5. In the node-dev container/program folder, install dependencies if needed:
   npm install
6. Start server:
   node index.js
7. Export the JSON file for submission. Replace 3035111999 with your student ID:
   mongoexport -d=Cities -c=cities5000 --jsonArray --sort='{Population: -1}' --out=3035111999.json
8. Submit index.js, package.json, and the exported JSON file. If your course asks for a GenAI report, submit that too.
