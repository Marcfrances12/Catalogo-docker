const express = require('express');

const PORT = 4200;
const app = express();

app.use(express.static(__dirname));

app.listen(PORT, () => {
  console.log(`Frontend en http://localhost:${PORT}`);
});
