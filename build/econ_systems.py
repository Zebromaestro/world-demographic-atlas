"""Hand-written reference lists for the Economics explorer, imported by build/econ.py.

POLITIES: states ruled by a communist (Marxist-Leninist) party, and states that described themselves as
"national democratic" (socialist-oriented), with the present-day countries they correspond to. Dates follow
Wikipedia's "List of communist states" (checked 2026-12-15), which groups them as self-described socialist states,
people's democratic states (both counted here as communist party rule, kind 'ml') and national democratic states
(kind 'nd'). Short-lived states that lasted under two years (Bavaria 1919, Hungary 1919 and others), Soviet
predecessor republics before 1919 and Tuva (1921-1944) are left out.

EVENTS: economic turning points shown on the Systems page and on country charts. Each has its sources; the
descriptions are short neutral summaries of those pages. 'dir' says which way policy moved: 'state' (towards state
ownership or planning), 'market' (towards private ownership and markets) or 'shock' (war, famine, collapse).
"""

LIST_URL = 'https://en.wikipedia.org/wiki/List_of_communist_states'
W = 'https://en.wikipedia.org/wiki/'

SOVIET = ['RUS', 'UKR', 'BLR', 'ARM', 'AZE', 'GEO', 'KAZ', 'KGZ', 'TJK', 'TKM', 'UZB', 'EST', 'LVA', 'LTU', 'MDA']
YUGO = ['SRB', 'HRV', 'SVN', 'BIH', 'MKD', 'MNE', 'XKX']

# name, present-day countries, segments (from, to or None = still in power, kind), part of the present-day
# country only (True for East Germany, North Vietnam before 1975, South Yemen), per-country start years, note
POLITIES = [
    dict(id='SUN', name='Soviet Union', isos=SOVIET, seg=[(1917, 1991, 'ml')],
         start={'UKR': 1919, 'BLR': 1920, 'ARM': 1920, 'AZE': 1920, 'GEO': 1921, 'KAZ': 1920, 'KGZ': 1920, 'TJK': 1920,
                'TKM': 1920, 'UZB': 1920, 'EST': 1940, 'LVA': 1940, 'LTU': 1940, 'MDA': 1940},
         note='Soviet Russia from November 1917; the Soviet Union was formed in December 1922 and dissolved in December 1991. '
              'Soviet rule reached Ukraine, Belarus, the Caucasus and Central Asia in 1919-1921; Estonia, Latvia, Lithuania and '
              'Moldova were annexed in 1940 (and occupied by Germany in 1941-1944).'),
    dict(id='MNG', name='Mongolia', isos=['MNG'], seg=[(1924, 1990, 'ml')]),
    dict(id='ALB', name='Albania', isos=['ALB'], seg=[(1946, 1991, 'ml')]),
    dict(id='YUG', name='Yugoslavia', isos=YUGO, seg=[(1945, 1992, 'ml')],
         note='Federal state dissolved in 1991-1992; its republics held multiparty elections in 1990.'),
    dict(id='BGR', name='Bulgaria', isos=['BGR'], seg=[(1947, 1991, 'ml')]),
    dict(id='ROU', name='Romania', isos=['ROU'], seg=[(1947, 1989, 'ml')]),
    dict(id='POL', name='Poland', isos=['POL'], seg=[(1948, 1989, 'ml')]),
    dict(id='CSK', name='Czechoslovakia', isos=['CZE', 'SVK'], seg=[(1948, 1990, 'ml')]),
    dict(id='HUN', name='Hungary', isos=['HUN'], seg=[(1949, 1989, 'ml')]),
    dict(id='DDR', name='East Germany', isos=['DEU'], part=True, seg=[(1949, 1990, 'ml')],
         note='The German Democratic Republic, about a quarter of present-day Germany’s population; it joined the Federal Republic in October 1990.'),
    dict(id='CHN', name='China', isos=['CHN'], seg=[(1949, None, 'ml')]),
    dict(id='PRK', name='North Korea', isos=['PRK'], seg=[(1948, None, 'ml')]),
    dict(id='VNM', name='Vietnam', isos=['VNM'], seg=[(1945, None, 'ml')],
         note='North Vietnam from 1945 (in control of the north from 1954); the whole country from 1975 and unified in 1976.'),
    dict(id='LAO', name='Laos', isos=['LAO'], seg=[(1975, None, 'ml')]),
    dict(id='KHM', name='Cambodia', isos=['KHM'], seg=[(1975, 1992, 'ml')],
         note='Democratic Kampuchea (Khmer Rouge) 1975-1979, then the People’s Republic of Kampuchea and State of Cambodia.'),
    dict(id='CUB', name='Cuba', isos=['CUB'], seg=[(1959, None, 'ml')]),
    dict(id='AFG', name='Afghanistan', isos=['AFG'], seg=[(1978, 1979, 'ml'), (1979, 1992, 'nd')]),
    dict(id='YMD', name='South Yemen', isos=['YEM'], part=True, seg=[(1970, 1990, 'ml')],
         note='The People’s Democratic Republic of Yemen; it merged with North Yemen in 1990.'),
    dict(id='ETH', name='Ethiopia', isos=['ETH'], seg=[(1974, 1987, 'nd'), (1987, 1991, 'ml')]),
    dict(id='SOM', name='Somalia', isos=['SOM'], seg=[(1969, 1991, 'ml')]),
    dict(id='AGO', name='Angola', isos=['AGO'], seg=[(1975, 1977, 'nd'), (1977, 1992, 'ml')]),
    dict(id='MOZ', name='Mozambique', isos=['MOZ'], seg=[(1975, 1990, 'ml')]),
    dict(id='BEN', name='Benin', isos=['BEN'], seg=[(1977, 1990, 'ml')]),
    dict(id='COG', name='Congo', isos=['COG'], seg=[(1963, 1969, 'nd'), (1969, 1992, 'ml')]),
    dict(id='GRD', name='Grenada', isos=['GRD'], seg=[(1979, 1983, 'nd')]),
]


def src(*titles):
    return [[t.replace('_', ' '), W + t] for t in titles]


EVENTS = [
    dict(y=1921, isos=['RUS'], t='New Economic Policy', dir='market',
         d='After the requisitioning of War Communism, Lenin’s government allowed private trade, small private firms and the sale of farm surpluses.',
         src=src('New_Economic_Policy')),
    dict(y=1928, isos=SOVIET[:11], t='First five-year plan and collectivisation', dir='state',
         d='Central planning of industry began and the New Economic Policy ended; forced collectivisation of farms followed from 1929.',
         src=src('First_five-year_plan', 'Collectivization_in_the_Soviet_Union')),
    dict(y=1930, y1=1933, isos=['UKR', 'KAZ', 'RUS'], t='Soviet famine', dir='shock',
         d='Famine during collectivisation killed millions of people, most of them in Ukraine and Kazakhstan.',
         src=src('Soviet_famine_of_1930–1933')),
    dict(y=1950, isos=['CHN'], t='Land reform', dir='state',
         d='Land was taken from landlords and redistributed to peasants, then pooled into cooperatives and collectives from the mid-1950s.',
         src=src('Land_Reform_Movement')),
    dict(y=1950, isos=YUGO, t='Workers’ self-management', dir='market',
         d='After the 1948 split with Stalin, Yugoslavia handed the running of firms to workers’ councils and left more room for markets than the rest of the Eastern bloc.',
         src=src('Socialist_self-management')),
    dict(y=1950, y1=1953, isos=['KOR', 'PRK'], t='Korean War', dir='shock',
         d='War devastated both Koreas; the 1953 armistice left the peninsula divided.',
         src=src('Korean_War')),
    dict(y=1958, y1=1962, isos=['CHN'], t='Great Leap Forward', dir='state',
         d='A campaign to merge farms into people’s communes and industrialise at speed; it led to the Great Chinese Famine of 1959-1961.',
         src=src('Great_Leap_Forward', 'Great_Chinese_Famine')),
    dict(y=1959, isos=['CUB'], t='Cuban Revolution', dir='state',
         d='Fidel Castro’s forces took power; land and most private businesses were nationalised during the 1960s.',
         src=src('Cuban_Revolution', 'Economy_of_Cuba')),
    dict(y=1966, y1=1976, isos=['CHN'], t='Cultural Revolution', dir='shock',
         d='A political campaign that disrupted schools, government and production for a decade.',
         src=src('Cultural_Revolution')),
    dict(y=1968, isos=['HUN'], t='New Economic Mechanism', dir='market',
         d='Hungary gave state firms more freedom and let some prices follow the market (“goulash communism”).',
         src=src('New_Economic_Mechanism')),
    dict(y=1974, isos=['ETH'], t='The Derg', dir='state',
         d='Ethiopia’s military junta nationalised land and most large businesses in 1975.',
         src=src('Derg')),
    dict(y=1975, isos=['CHL'], t='Chile’s market reforms', dir='market',
         d='Chile’s military government, advised by economists known as the Chicago Boys, privatised state firms, cut tariffs and deregulated.',
         src=src('Chicago_Boys')),
    dict(y=1975, y1=1979, isos=['KHM'], t='Khmer Rouge rule', dir='shock',
         d='The regime abolished money, markets and private property and forced city dwellers into rural labour; a large share of the population died.',
         src=src('Khmer_Rouge')),
    dict(y=1978, isos=['CHN'], t='Reform and opening up', dir='market',
         d='Deng Xiaoping’s reforms began with household farming and special economic zones; private firms and foreign investment grew while the Communist Party kept power.',
         src=src('Reform_and_opening_up')),
    dict(y=1979, isos=['GBR'], t='Thatcher government', dir='market',
         d='The UK privatised state industries, cut top tax rates and curbed trade union power during the 1980s.',
         src=src('Thatcherism')),
    dict(y=1986, isos=['VNM'], t='Đổi Mới', dir='market',
         d='Vietnam’s Communist Party adopted a “socialist-oriented market economy”, ending collective farming and opening up to private business and trade.',
         src=src('Đổi_Mới')),
    dict(y=1986, isos=['LAO'], t='New Economic Mechanism', dir='market',
         d='Laos began moving from central planning to markets, freeing most prices and allowing private enterprise.',
         src=src('Economy_of_Laos')),
    dict(y=1987, isos=SOVIET, t='Perestroika', dir='market',
         d='Gorbachev’s restructuring allowed cooperatives and some private business, while the planned economy fell into crisis.',
         src=src('Perestroika')),
    dict(y=1989, isos=['POL', 'HUN', 'DEU', 'CZE', 'SVK', 'BGR', 'ROU'], t='Revolutions of 1989', dir='market',
         d='Communist governments across Central and Eastern Europe fell; most moved to market economies during the 1990s.',
         src=src('Revolutions_of_1989', 'Fall_of_the_Berlin_Wall')),
    dict(y=1990, isos=['POL'], t='Balcerowicz Plan', dir='market',
         d='Poland freed prices, cut subsidies and opened trade almost overnight (“shock therapy”).',
         src=src('Balcerowicz_Plan')),
    dict(y=1990, isos=['DEU'], t='German reunification', dir='market',
         d='East Germany joined the Federal Republic; its state firms were privatised or closed.',
         src=src('German_reunification', 'Economy_of_East_Germany')),
    dict(y=1990, isos=['MNG'], t='Mongolian Revolution of 1990', dir='market',
         d='Peaceful protests ended one-party rule and Mongolia moved to a market economy.',
         src=src('Mongolian_Revolution_of_1990')),
    dict(y=1991, isos=SOVIET, t='Dissolution of the Soviet Union', dir='shock',
         d='The Soviet Union broke up into 15 independent countries.',
         src=src('Dissolution_of_the_Soviet_Union')),
    dict(y=1991, isos=['CUB'], t='Special Period', dir='shock',
         d='The loss of Soviet aid and trade brought a deep crisis; Cuba allowed limited self-employment, tourism and foreign investment.',
         src=src('Special_Period')),
    dict(y=1991, isos=['IND'], t='Economic liberalisation', dir='market',
         d='After a balance-of-payments crisis India cut industrial licensing, tariffs and state monopolies.',
         src=src('Economic_liberalisation_in_India')),
    dict(y=1992, isos=['RUS'], t='Price liberalisation and privatisation', dir='market',
         d='Russia freed most prices in January 1992 and privatised thousands of state firms through vouchers and later loans-for-shares deals.',
         src=src('Privatization_in_Russia')),
    dict(y=1992, isos=['EST'], t='Estonia’s reforms', dir='market',
         d='Estonia introduced its own currency backed by a currency board (1992) and a flat income tax (1994).',
         src=src('Economy_of_Estonia')),
    dict(y=1994, y1=1998, isos=['PRK'], t='North Korean famine', dir='shock',
         d='After Soviet aid ended, the state food distribution system collapsed; informal markets spread.',
         src=src('1990s_North_Korean_famine')),
    dict(y=1999, isos=['VEN'], t='Bolivarian Revolution', dir='state',
         d='Hugo Chávez took office; his government later nationalised oil projects, utilities and other firms and imposed price and currency controls.',
         src=src('Bolivarian_Revolution', 'Economy_of_Venezuela')),
    dict(y=2002, isos=['PRK'], t='July 2002 measures', dir='market',
         d='North Korea raised state prices and wages and tolerated more market trading.',
         src=src('Economy_of_North_Korea')),
    dict(y=2011, isos=['CUB'], t='Cuba’s 2011 guidelines', dir='market',
         d='The Communist Party expanded self-employment and allowed people to buy and sell homes and cars.',
         src=src('Economy_of_Cuba')),
    dict(y=2014, isos=['VEN'], t='Venezuelan crisis', dir='shock',
         d='As oil prices fell and oil output declined, GDP collapsed and hyperinflation followed.',
         src=src('Crisis_in_Venezuela')),
    dict(y=2021, isos=['CUB'], t='Currency unification and private firms', dir='market',
         d='Cuba merged its two currencies and legalised small and medium-sized private businesses.',
         src=src('Economy_of_Cuba')),
]
