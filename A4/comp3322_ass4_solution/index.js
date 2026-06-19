var express = require('express');
var mongoose = require('mongoose');
var app = express();

var mongoUrl = 'mongodb://mongodb:27017/Cities';

mongoose.connect(mongoUrl);

mongoose.connection.on('connected', function() {
  console.log('Connected to MongoDB');
});

mongoose.connection.on('error', function(err) {
  console.error('MongoDB connection error:', err.message);
});

mongoose.connection.on('disconnected', function() {
  console.error('MongoDB connection lost');
  process.exit(1);
});

var citySchema = new mongoose.Schema({
  _id: Number,
  'UTF8 Name': String,
  'ASCII Name': String,
  Latitude: Number,
  Longitude: Number,
  'Alpha-2 Code': String,
  'ISO Name EN': String,
  Population: Number,
  Timezone: String,
  'Modification Date': String
}, { collection: 'cities5000', versionKey: false });

var City = mongoose.model('City', citySchema);

function makeCoordinates(doc) {
  var obj = doc.toObject ? doc.toObject() : doc;
  obj.Coordinates = {
    Lat: obj.Latitude,
    Lng: obj.Longitude
  };
  delete obj._id;
  delete obj.Latitude;
  delete obj.Longitude;
  return obj;
}

function cityFields(doc) {
  return {
    'ASCII Name': doc['ASCII Name'],
    'Alpha-2 Code': doc['Alpha-2 Code'],
    'ISO Name EN': doc['ISO Name EN'],
    Population: doc.Population,
    Timezone: doc.Timezone,
    Coordinates: {
      Lat: doc.Latitude,
      Lng: doc.Longitude
    }
  };
}

function alphaCodeFields(doc) {
  return {
    'ASCII Name': doc['ASCII Name'],
    Population: doc.Population,
    Timezone: doc.Timezone,
    Coordinates: {
      Lat: doc.Latitude,
      Lng: doc.Longitude
    }
  };
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function asyncHandler(fn) {
  return function(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

app.get('/cities/v1/all', asyncHandler(async function(req, res) {
  var hasGte = Object.prototype.hasOwnProperty.call(req.query, 'gte');
  var hasLte = Object.prototype.hasOwnProperty.call(req.query, 'lte');
  var query = {};
  var sort = {};

  if (hasGte || hasLte) {
    query.Population = {};

    if (hasGte) {
      var gteValue = Number(req.query.gte);
      if (!Number.isFinite(gteValue)) {
        var invalidGteMessage = 'No record for this population range: gte=' + req.query.gte;
        return res.status(404).json({ error: invalidGteMessage });
      }
      query.Population.$gte = gteValue;
    }

    if (hasLte) {
      var lteValue = Number(req.query.lte);
      if (!Number.isFinite(lteValue)) {
        var invalidLteMessage = 'No record for this population range: lte=' + req.query.lte;
        return res.status(404).json({ error: invalidLteMessage });
      }
      query.Population.$lte = lteValue;
    }

    sort = { Population: -1 };
  } else {
    sort = { 'Alpha-2 Code': 1, Population: 1 };
  }

  var docs = await City.find(query).sort(sort).lean();

  if ((hasGte || hasLte) && docs.length === 0) {
    var parts = [];
    if (hasLte) parts.push('lte=' + req.query.lte);
    if (hasGte) parts.push('gte=' + req.query.gte);
    return res.status(404).json({ error: 'No record for this population range: ' + parts.join(' ') });
  }

  res.status(200).json(docs.map(makeCoordinates));
}));

app.get(/^\/cities\/v1\/alpha\/?$/, asyncHandler(async function(req, res) {
  var codes = await City.aggregate([
    {
      $group: {
        _id: '$Alpha-2 Code',
        Name: { $first: '$ISO Name EN' }
      }
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        Code: '$_id',
        Name: 1
      }
    }
  ]);

  res.status(200).json(codes);
}));

app.get('/cities/v1/alpha/:code', asyncHandler(async function(req, res) {
  var code = req.params.code.toUpperCase();
  var docs = await City.find({ 'Alpha-2 Code': code })
    .sort({ Population: -1 })
    .lean();

  if (docs.length === 0) {
    return res.status(404).json({ error: 'No record for this alpha code ' + code });
  }

  res.status(200).json(docs.map(alphaCodeFields));
}));

app.get(/^\/cities\/v1\/timezone\/?$/, asyncHandler(async function(req, res) {
  var timezones = await City.distinct('Timezone');
  var result = {};

  timezones.sort().forEach(function(timezone) {
    if (typeof timezone !== 'string') return;
    var firstSlash = timezone.indexOf('/');
    if (firstSlash === -1) return;

    var region = timezone.slice(0, firstSlash);
    var area = timezone.slice(firstSlash + 1);

    if (!result[region]) result[region] = [];
    if (!result[region].includes(area)) result[region].push(area);
  });

  var sortedResult = {};
  Object.keys(result).sort().forEach(function(region) {
    sortedResult[region] = result[region].sort();
  });

  res.status(200).json(sortedResult);
}));

app.get(/^\/cities\/v1\/timezone\/([^\/]+)(?:\/(.+))?\/?$/, asyncHandler(async function(req, res) {
  var region = req.params[0];
  var area = req.params[1];
  var requested = area ? region + '/' + area : region;
  var query;

  if (area) {
    query = { Timezone: requested };
  } else {
    query = { Timezone: new RegExp('^' + escapeRegExp(region) + '/') };
  }

  var docs = await City.find(query).sort({ Population: -1 }).lean();

  if (docs.length === 0) {
    return res.status(404).json({ error: 'No record for this request - ' + requested });
  }

  res.status(200).json(docs.map(cityFields));
}));

app.get('/cities/v1/:city', asyncHandler(async function(req, res) {
  var city = req.params.city;
  var query = {};

  if (req.query.partial === 'true') {
    query['ASCII Name'] = new RegExp(escapeRegExp(city));
  } else {
    query['ASCII Name'] = city;
  }

  if (req.query.alpha) {
    query['Alpha-2 Code'] = req.query.alpha.toUpperCase();
  } else if (req.query.region) {
    query.Timezone = new RegExp('^' + escapeRegExp(req.query.region) + '/');
  }

  var docs = await City.find(query).sort({ Population: -1 }).lean();

  if (docs.length === 0) {
    return res.status(404).json({ error: 'No record for this city name ' + city });
  }

  res.status(200).json(docs.map(cityFields));
}));

app.use(function(req, res) {
  res.status(400).json({ error: 'Cannot ' + req.method + ' ' + req.originalUrl });
});

// error handler
app.use(function(err, req, res, next) {
  res.status(err.status || 500);
  res.json({'error': err.message});
});

app.listen(8080, () => {
  console.log('City app listening on port 8080!')
});
