/** Discord custom emoji codes. Swap a value here to change every post that uses it. */
export const DISCORD_EMOJIS = {
  trophy: '<a:86269trophy:1248060542363373568>',
  thorium: '<:Thorium:1587325567269605475>',
  thoriumSpin: '<a:thoriumspin:1587326148579303434>',
  greenFire: '<a:GreenFire:1402095142999162910>',
  fire: '<:FIRE:1403962436712792157>',
  darkRedFire: '<a:8133darkredfire:1248059852081729556>',
  alert: '<a:37496alert:1248059979940892692>',
  siren: '<:normalsiren:1383166172979003542>',
  arrowRed: '<a:73288animatedarrowred:1248060530573316117>',
  celebrate: '<a:BERZCelebrate:1307949689257328761>',
  berzerker: '<:BERZERKER:1384950025121042442>',
  berzGG: '<a:BERZGG:1303381028941074542>',
  moneyBag: '<a:79197moneybag:1248060540451033118>',
  moneyWings: '<a:72389moneywings:1248060539054198926>',
  crown: '<a:18998crown:1248060545085607998>',
  rainbowHeart: '<a:52512rainbowheart:1248060641449738290>',
  darkmatter: '<:darkmatter:1385493300743508100>',
  baldBerz: '<:BaldBERZ:1471756706760622213>',
} as const

export type DiscordEmojiKey = keyof typeof DISCORD_EMOJIS
