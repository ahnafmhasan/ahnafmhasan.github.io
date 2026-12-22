const MOVIE_SERIES_METADATA: Record<string, string> = {
  'kingdom of heaven': 'Ridley Scott / 2005',
  interstellar: 'Christopher Nolan / 2014',
  'the river': 'Jean Renoir / 1951',
  'pirates of the caribbean': 'Gore Verbinski, Rob Marshall & Joachim Rønning / 2003–2017',
  'pirates of the carribean': 'Gore Verbinski, Rob Marshall & Joachim Rønning / 2003–2017',
  'the lord of the rings': 'Peter Jackson / 2001–2003',
  'dead poets society': 'Peter Weir / 1989',
  'taste of cherry': 'Abbas Kiarostami / 1997',
  'good will hunting': 'Gus Van Sant / 1997',
  'the theory of everything': 'James Marsh / 2014',
  'a beautiful mind': 'Ron Howard / 2001',
  gattaca: 'Andrew Niccol / 1997',
  'the holdovers': 'Alexander Payne / 2023',
  "ferris bueller's day off": 'John Hughes / 1986',
  chicchore: 'Nitesh Tiwari / 2019',
  chhichhore: 'Nitesh Tiwari / 2019',
  'the grand budapest hotel': 'Wes Anderson / 2014',
  'forrest gump': 'Robert Zemeckis / 1994',
  'pulp fiction': 'Quentin Tarantino / 1994',
  'game of thrones': 'David Benioff & D. B. Weiss / 2011–2019',
  'whisper of the heart': 'Yoshifumi Kondō / 1995',
  'the parable of two': 'Satyajit Ray / 1964',
  '12 angry men': 'Sidney Lumet / 1957',
  'the matrix': 'The Wachowskis / 1999',
  'apur sansar': 'Satyajit Ray / 1959',
  inception: 'Christopher Nolan / 2010',
  dune: 'Denis Villeneuve / 2021–2024',
  'the green mile': 'Frank Darabont / 1999',
  'captain phillips': 'Paul Greengrass / 2013',
  'the pursuit of happyness': 'Gabriele Muccino / 2006',
  'the intouchables': 'Olivier Nakache & Éric Toledano / 2011',
  'the shawshank redemption': 'Frank Darabont / 1994',
  soul: 'Pete Docter / 2020',
  'freedom writers': 'Richard LaGravenese / 2007',
  'the bucket list': 'Rob Reiner / 2007',
  'the pianist': 'Roman Polanski / 2002',
  'blade runner 2049': 'Denis Villeneuve / 2017',
  'princess mononoke': 'Hayao Miyazaki / 1997',
  'star wars': 'George Lucas / 1977–present',
  'family guy': 'Seth MacFarlane / 1999–present',
  'fight club': 'David Fincher / 1999',
  'mona lisa smile': 'Mike Newell / 2003',
  'the kite runner': 'Marc Forster / 2007',
};

function normalizeMovieKey(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function resolveMovieSeriesSubtitle(title: string, existingSubtitle: string): string {
  const trimmed = existingSubtitle.trim();
  const hasYear = /\b\d{4}\b/.test(trimmed);
  if (trimmed && hasYear) {
    return trimmed;
  }

  const matched = MOVIE_SERIES_METADATA[normalizeMovieKey(title)];
  if (matched) {
    return matched;
  }

  return trimmed;
}
