(function () {
  'use strict';

  var LED_COLORS = [
    { name: 'Red', value: '#ff0000' },
    { name: 'Green', value: '#00ff00' },
    { name: 'Yellow', value: '#ffee00' },
    { name: 'Blue', value: '#4040ff' },
    { name: 'White', value: '#eeeeee' }
  ];
  var LED_COLORS_ORIG = [
    { name: 'Red', value: '#ff2a2a' },
    { name: 'Green', value: '#00e600' },
    { name: 'Yellow', value: '#ffd000' },
    { name: 'Blue', value: '#2997ff' },
    { name: 'White', value: '#ffffff' }
  ];

  // Set 1A: Digits (0-9)
  var DIGITS = [
    { label: '0', hex: '0x3c666e7666663c00' },
    { label: '1', hex: '0x1838181818187e00' },
    { label: '2', hex: '0x3c66060c18307e00' },
    { label: '3', hex: '0x3c66061c06663c00' },
    { label: '4', hex: '0x0c1c3c6c7e0c0c00' },
    { label: '5', hex: '0x7e607c0606663c00' },
    { label: '6', hex: '0x3c607c6666663c00' },
    { label: '7', hex: '0x7e66060c18181800' },
    { label: '8', hex: '0x3c66663c66663c00' },
    { label: '9', hex: '0x3c66663e060c3800' }
  ];

  // Set 1B: Letters (A-Z, a-z)
  var LETTERS = [
    { label: 'A', hex: '0x183c66667e666600' },
    { label: 'B', hex: '0x7c66667c66667c00' },
    { label: 'C', hex: '0x3c66606060663c00' },
    { label: 'D', hex: '0x786c6666666c7800' },
    { label: 'E', hex: '0x7e60607860607e00' },
    { label: 'F', hex: '0x7e60607860606000' },
    { label: 'G', hex: '0x3c66606e66663e00' },
    { label: 'H', hex: '0x6666667e66666600' },
    { label: 'I', hex: '0x3c18181818183c00' },
    { label: 'J', hex: '0x1e0c0c0c6c6c3800' },
    { label: 'K', hex: '0x666c7870786c6600' },
    { label: 'L', hex: '0x6060606060607e00' },
    { label: 'M', hex: '0x63777f6b63636300' },
    { label: 'N', hex: '0x66767e7e6e666600' },
    { label: 'O', hex: '0x3c66666666663c00' },
    { label: 'P', hex: '0x7c66667c60606000' },
    { label: 'Q', hex: '0x3c6666666e3c0600' },
    { label: 'R', hex: '0x7c66667c6c666600' },
    { label: 'S', hex: '0x3c66603c06663c00' },
    { label: 'T', hex: '0x7e18181818181800' },
    { label: 'U', hex: '0x6666666666663c00' },
    { label: 'V', hex: '0x66666666663c1800' },
    { label: 'W', hex: '0x6363636b7f776300' },
    { label: 'X', hex: '0x66663c183c666600' },
    { label: 'Y', hex: '0x6666663c18181800' },
    { label: 'Z', hex: '0x7e060c1830607e00' },
    { label: 'a', hex: '0x00003c063e663e00' },
    { label: 'b', hex: '0x60607c6666667c00' },
    { label: 'c', hex: '0x00003c6660663c00' },
    { label: 'd', hex: '0x06063e6666663e00' },
    { label: 'e', hex: '0x00003c667e603c00' },
    { label: 'f', hex: '0x1c36307830303000' },
    { label: 'g', hex: '0x00003e66663e063c' },
    { label: 'h', hex: '0x60607c6666666600' },
    { label: 'i', hex: '0x1800381818183c00' },
    { label: 'j', hex: '0x0c001c0c0c0c6c38' },
    { label: 'k', hex: '0x6060666c786c6600' },
    { label: 'l', hex: '0x3818181818183c00' },
    { label: 'm', hex: '0x0000667f7f6b6300' },
    { label: 'n', hex: '0x00007c6666666600' },
    { label: 'o', hex: '0x00003c6666663c00' },
    { label: 'p', hex: '0x00007c66667c6060' },
    { label: 'q', hex: '0x00003e66663e0606' },
    { label: 'r', hex: '0x00006e7660606000' },
    { label: 's', hex: '0x00003e603c067c00' },
    { label: 't', hex: '0x30307c3030361c00' },
    { label: 'u', hex: '0x0000666666663e00' },
    { label: 'v', hex: '0x00006666663c1800' },
    { label: 'w', hex: '0x0000636b7f7f3600' },
    { label: 'x', hex: '0x0000663c183c6600' },
    { label: 'y', hex: '0x00006666663e063c' },
    { label: 'z', hex: '0x00007e0c18307e00' }
  ];

  // Set 1C: All 57 signs with columns inverted vertically to match the original site
  var SIGNS = [
    { label: '+', hex: '0x000008083e080800' },
    { label: '-', hex: '0x000000003c000000' },
    { label: '*', hex: '0x0000361c7f1c3600' },
    { label: '/', hex: '0x0000060c18306000' },
    { label: '%', hex: '0x0060660c18306606' },
    { label: '=', hex: '0x0000003c003c0000' },
    { label: '~', hex: '0x000000003a6c0000' },
    { label: '^', hex: '0x0008142241000000' },
    { label: '<', hex: '0x00060c1830180c06' },
    { label: '>', hex: '0x006030180c183060' },
    { label: '(', hex: '0x00060c1818180c06' },
    { label: ')', hex: '0x0060301818183060' },
    { label: '[', hex: '0x001e18181818181e' },
    { label: ']', hex: '0x0078181818181878' },
    { label: '{', hex: '0x000e18183018180e' },
    { label: '}', hex: '0x007018180c181870' },
    { label: '.', hex: '0x0000000000006060' },
    { label: ':', hex: '0x0000181800181800' },
    { label: ';', hex: '0x0000181800181830' },
    { label: ',', hex: '0x0000000030303060' },
    { label: '!', hex: '0x00183c3c18180018' },
    { label: '?', hex: '0x003c66061c180018' },
    { label: '@', hex: '0x0038445c58423c00' },
    { label: '&', hex: '0x003c663c2865663f' },
    { label: '$', hex: '0x00081e201c023c08' },
    { label: '#', hex: '0x0036367f367f3636' },
    { label: '↓', hex: '0x00081c3e7f1c1c1c' },
    { label: '↑', hex: '0x001c1c1c7f3e1c08' },
    { label: '→', hex: '0x00080c7e7f7e0c08' },
    { label: '←', hex: '0x0008183f7f3f1808' },
    { label: '▼', hex: '0x00081c1c3e3e7f7f' },
    { label: '▲', hex: '0x007f7f3e3e1c1c08' },
    { label: '▶', hex: '0x0060787e7f7e7860' },
    { label: '◀', hex: '0x00030f3f7f3f0f03' },
    { label: '☺', hex: '0x003e41554155493e' },
    { label: '☻', hex: '0x003e7f6b7f6b773e' },
    { label: '♥', hex: '0x0022777f7f3e1c08' },
    { label: '♦', hex: '0x00081c3e7f3e1c08' },
    { label: '♣', hex: '0x00081c2a7f2a081c' },
    { label: '♠', hex: '0x00081c3e7f3e081c' },
    { label: '•', hex: '0x00001c3e3e3e1c00' },
    { label: '◘', hex: '0xffffe3c1c1c1e3ff' },
    { label: '○', hex: '0x00001c2222221c00' },
    { label: '◙', hex: '0xffffe3dddddde3ff' },
    { label: '♂', hex: '0x000f030539484830' },
    { label: '♀', hex: '0x00083e081c22221c' },
    { label: '♪', hex: '0x0018141010307060' },
    { label: '♫', hex: '0x000f191113377660' },
    { label: '☼', hex: '0x00082a1c771c2a08' },
    { label: '¤', hex: '0x00081c2a082a1c08' },
    { label: 'ü', hex: '0x0066666666006666' },
    { label: '↔', hex: '0x000014227f221400' },
    { label: '"', hex: '0x0036361400000000' },
    { label: '\\', hex: '0x00006030180c0600' },
    { label: '`', hex: '0x000c0c0600000000' },
    { label: "'", hex: '0x0018181830000000' },
    { label: '⌂', hex: '0x00081c366341417f' }
  ];

  // Set 2A: Digits from original Set №2 (converted in place to standard row-major library hex)
  var DIGITS_SET2 = [
    { label: '1', hex: '0x307030303030fc00' },
    { label: '2', hex: '0x78cc0c3860ccfc00' },
    { label: '3', hex: '0x78cc0c380ccc7800' },
    { label: '4', hex: '0x1c3c6cccfe0c1e00' },
    { label: '5', hex: '0xfcc0f80c0ccc7800' },
    { label: '6', hex: '0x3860c0f8cccc7800' },
    { label: '7', hex: '0xfccc0c1830303000' },
    { label: '8', hex: '0x78cccc78cccc7800' },
    { label: '9', hex: '0x78cccc7c0c187000' },
    { label: '0', hex: '0x7cc6cedef6e67c00' }
  ];
 
  // Set 2B: Letters from original Set №2 (converted in place to standard row-major library hex)
  var LETTERS_SET2 = [
    { label: 'A', hex: '0x3078ccccfccccc00' },
    { label: 'B', hex: '0xfc66667c6666fc00' },
    { label: 'C', hex: '0x3c66c0c0c0663c00' },
    { label: 'D', hex: '0xf86c6666666cf800' },
    { label: 'E', hex: '0xfe6268786862fe00' },
    { label: 'F', hex: '0xfe6268786860f000' },
    { label: 'G', hex: '0x3c66c0c0ce663e00' },
    { label: 'H', hex: '0xccccccfccccccc00' },
    { label: 'I', hex: '0x7830303030307800' },
    { label: 'J', hex: '0x1e0c0c0ccccc7800' },
    { label: 'K', hex: '0xe6666c786c66e600' },
    { label: 'L', hex: '0xf06060606266fe00' },
    { label: 'M', hex: '0xc6eefefed6c6c600' },
    { label: 'N', hex: '0xc6e6f6decec6c600' },
    { label: 'O', hex: '0x386cc6c6c66c3800' },
    { label: 'P', hex: '0xfc66667c6060f000' },
    { label: 'Q', hex: '0x78ccccccdc781c00' },
    { label: 'R', hex: '0xfc66667c6c66e600' },
    { label: 'S', hex: '0x78cce0701ccc7800' },
    { label: 'T', hex: '0xfcb4303030307800' },
    { label: 'U', hex: '0xccccccccccccfc00' },
    { label: 'V', hex: '0xcccccccccc783000' },
    { label: 'W', hex: '0xc6c6c6d6feeec600' },
    { label: 'X', hex: '0xc6c66c386cc6c600' },
    { label: 'Y', hex: '0xcccccc7830307800' },
    { label: 'Z', hex: '0xfec68c183266fe00' },
    { label: 'Space', hex: '0x0000000000000000' },
    { label: 'a', hex: '0x0000780c7ccc7600' },
    { label: 'b', hex: '0xe060607c6666dc00' },
    { label: 'c', hex: '0x000078ccc0cc7800' },
    { label: 'd', hex: '0x1c0c0c7ccccc7600' },
    { label: 'e', hex: '0x000078ccfcc07800' },
    { label: 'f', hex: '0x386c60f06060f000' },
    { label: 'g', hex: '0x000076cccc7c0cf8' },
    { label: 'h', hex: '0xe0606c766666e600' },
    { label: 'i', hex: '0x3000703030307800' },
    { label: 'j', hex: '0x0c000c0c0ccccc78' },
    { label: 'k', hex: '0xe060666c786ce600' },
    { label: 'l', hex: '0x7030303030307800' },
    { label: 'm', hex: '0x0000ccfefed6c600' },
    { label: 'n', hex: '0x0000f8cccccccc00' },
    { label: 'o', hex: '0x000078cccccc7800' },
    { label: 'p', hex: '0x0000dc66667c60f0' },
    { label: 'q', hex: '0x000076cccc7c0c1e' },
    { label: 'r', hex: '0x0000dc766660f000' },
    { label: 's', hex: '0x00007cc0780cf800' },
    { label: 't', hex: '0x10307c3030341800' },
    { label: 'u', hex: '0x0000cccccccc7600' },
    { label: 'v', hex: '0x0000cccccc783000' },
    { label: 'w', hex: '0x0000c6d6fefec600' },
    { label: 'x', hex: '0x0000c66c386cc600' },
    { label: 'y', hex: '0x0000cccccc7c0cf8' },
    { label: 'z', hex: '0x0000fc983064fc00' }
  ];
  
  // Set 2C: Signs from original Set №2 (converted in place to standard row-major library hex)
  var SIGNS_SET2 = [
    { label: '+', hex: '0x003030fc30300000' },
    { label: '-', hex: '0x000000fc00000000' },
    { label: '*', hex: '0x00663cff3c660000' },
    { label: '/', hex: '0x060c183060c08000' },
    { label: '%', hex: '0x00c6cc183066c600' },
    { label: '=', hex: '0x00fc0000fc000000' },
    { label: '~', hex: '0x76dc000000000000' },
    { label: '^', hex: '0x10386cc600000000' },
    { label: '<', hex: '0x183060c060301800' },
    { label: '>', hex: '0x6030180c18306000' },
    { label: '(', hex: '0x1830606060301800' },
    { label: ')', hex: '0x6030181818306000' },
    { label: '[', hex: '0x7860606060607800' },
    { label: ']', hex: '0x7818181818187800' },
    { label: '{', hex: '0x1c3030e030301c00' },
    { label: '}', hex: '0xe030301c3030e000' },
    { label: '.', hex: '0x0000000000303000' },
    { label: ':', hex: '0x0030300000303000' },
    { label: ';', hex: '0x0030300000303060' },
    { label: ',', hex: '0x0000000000303060' },
    { label: '!', hex: '0x183c3c1818001800' },
    { label: '?', hex: '0x78cc0c1830003000' },
    { label: '@', hex: '0x7cc6dededec07800' },
    { label: '&', hex: '0x386c3876dccc7600' },
    { label: '$', hex: '0x307cc0780cf83000' },
    { label: '#', hex: '0x3636fe36fe363600' },
    { label: '\\', hex: '0xc06030180c060200' },
    { label: '`', hex: '0x3030180000000000' },
    { label: "'", hex: '0x6060c00000000000' }
  ];

  // Set 2D: Other glyphs from original Set №2 (converted in place to standard row-major library hex)
  var OTHER_SET2 = [
    { label: '01', hex: '0x18187ec0c07e1818' },
    { label: '02', hex: '0x386c64f060e6fc00' },
    { label: '03', hex: '0xcccc78fc30fc3030' },
    { label: '04', hex: '0x3e63386c6c38cc78' },
    { label: '05', hex: '0x3c4299a1a199423c' },
    { label: '06', hex: '0x003366cc66330000' },
    { label: '07', hex: '0x3c42a5b9a5b9423c' },
    { label: '08', hex: '0x18187e1818007e00' },
    { label: '09', hex: '0x386c6c3800000000' },
    { label: '10', hex: '0x1030103800000000' },
    { label: '11', hex: '0x380c18303c000000' },
    { label: '12', hex: '0x380c180c38000000' },
    { label: '13', hex: '0x000066667c60c000' },
    { label: '14', hex: '0x7fdbdb7b1b1b1b00' },
    { label: '15', hex: '0x00cc663366cc0000' },
    { label: '16', hex: '0xc3c6ccbd376fcfc0' },
    { label: '17', hex: '0xc3c6ccde3366cc0f' },
    { label: '18', hex: '0xc023c62ddb356701' },
    { label: '19', hex: '0x30003060c0cc7800' },
    { label: '20', hex: '0xe000386cc6fec600' },
    { label: '21', hex: '0x0e00386cc6fec600' },
    { label: '22', hex: '0x386c007cc6fec600' },
    { label: '23', hex: '0x76dc007cc6fec600' },
    { label: '24', hex: '0xc6386cc6fec6c600' },
    { label: '25', hex: '0x30300078ccfc3c00' },
    { label: '26', hex: '0x3e6ccefecccce600' },
    { label: '27', hex: '0x78ccc078180c7800' },
    { label: '28', hex: '0xe000fc607860fc00' },
    { label: '29', hex: '0x1c00fc607860fc00' },
    { label: '30', hex: '0x3048fc607860fc00' },
    { label: '31', hex: '0x6c00fc607860fc00' },
    { label: '32', hex: '0xe000783030307800' },
    { label: '33', hex: '0x1c00783030307800' },
    { label: '34', hex: '0x3048007830307800' },
    { label: '35', hex: '0xcc00783030307800' },
    { label: '36', hex: '0xfc66f6f66666fc00' },
    { label: '37', hex: '0xfc00ccecdcccec00' },
    { label: '38', hex: '0x7000183c663c1800' },
    { label: '39', hex: '0x0e00183c663c1800' },
    { label: '40', hex: '0x3c66183c663c1800' },
    { label: '41', hex: '0x76dc007cc6c67c00' },
    { label: '42', hex: '0xc3183c66663c1800' },
    { label: '43', hex: '0x006c3810386c0000' },
    { label: '44', hex: '0x3a6ccebef66cb800' },
    { label: '45', hex: '0x7000666666663c00' },
    { label: '46', hex: '0x0e00666666663c00' },
    { label: '47', hex: '0x3c66006666663c00' },
    { label: '48', hex: '0xcc00cccccccccc78' },
    { label: '49', hex: '0x0e0066663c181800' },
    { label: '50', hex: '0xf0607c66667c60f0' },
    { label: '51', hex: '0x0078ccf8ccf8c0c0' },
    { label: '52', hex: '0xe000780c7ccc7e00' },
    { label: '53', hex: '0x1c00780c7ccc7e00' },
    { label: '54', hex: '0x7ec33c063e663f00' },
    { label: '55', hex: '0x76dc780c7ccc7e00' },
    { label: '56', hex: '0xcc00780c7ccc7e00' },
    { label: '57', hex: '0x3030780c7ccc7e00' },
    { label: '58', hex: '0x00007f0c7fcc7f00' },
    { label: '59', hex: '0x000078c0c0780c38' },
    { label: '60', hex: '0xe00078ccfcc07800' },
    { label: '61', hex: '0x1c0078ccfcc07800' },
    { label: '62', hex: '0x7ec33c667e603c00' },
    { label: '63', hex: '0xcc0078ccfcc07800' },
    { label: '64', hex: '0xe000703030307800' },
    { label: '65', hex: '0x3800703030307800' },
    { label: '66', hex: '0x7cc6381818183c00' },
    { label: '67', hex: '0xcc00703030307800' },
    { label: '68', hex: '0xd870d80c7ccc7800' },
    { label: '69', hex: '0x00f800f8cccccc00' },
    { label: '70', hex: '0x00e00078cccc7800' },
    { label: '71', hex: '0x001c0078cccc7800' },
    { label: '72', hex: '0x0078cc0078cccc78' },
    { label: '73', hex: '0x0076dc0078cccc78' },
    { label: '74', hex: '0x00cc0078cccc7800' },
    { label: '75', hex: '0x00063c6e7e763c60' },
    { label: '76', hex: '0x00e000cccccc7e00' },
    { label: '77', hex: '0x001c00cccccc7e00' },
    { label: '78', hex: '0x0078cc00cccccc7e' },
    { label: '79', hex: '0x00cc00cccccc7e00' },
    { label: '80', hex: '0x001c00cccc7c0cf8' },
    { label: '81', hex: '0x0000607c667c6000' },
    { label: '82', hex: '0x00cc00cccc7c0cf8' }
  ];

  // Set 3A: Digits from original Set №3 (converted in place to standard row-major library hex)
  var DIGITS_SET3 = [
    { label: '1', hex: '0x1030101010101038' },
    { label: '2', hex: '0x384404081020207c' },
    { label: '3', hex: '0x3844041804044438' },
    { label: '4', hex: '0x040c1424447c0404' },
    { label: '5', hex: '0x7c40407804044438' },
    { label: '6', hex: '0x3844407844444438' },
    { label: '7', hex: '0x7c04040810202020' },
    { label: '8', hex: '0x3844443844444438' },
    { label: '9', hex: '0x384444443c044438' },
    { label: '0', hex: '0x3844444444444438' }
  ];

  // Set 3B: Icons from original Set №3 (converted in place to standard row-major library hex)
  var ICONS_SET3 = [
    { label: 'Signal', hex: '0x0002020a0a2a2aaa' },
    { label: 'Bat-Empty', hex: '0x84848484848484fc' },
    { label: 'Bat-33', hex: '0x8484848484b484fc' },
    { label: 'Bat-50', hex: '0x848484b484b484fc' },
    { label: 'Bat-66', hex: '0x84b484b484b484fc' },
    { label: 'Bat-80', hex: '0x848484b4b4b484fc' },
    { label: 'Bat-100', hex: '0xb4b4b4b4b4b484fc' },
    { label: '✓', hex: '0x0001020488502000' },
    { label: '↓', hex: '0x38383838fe7c3810' },
    { label: '→', hex: '0x080cfefffe0c0800' },
    { label: '↑', hex: '0x10387cfe38383838' },
    { label: '←', hex: '0x10307fff7f301000' }
  ];

  // Set 3C: Extra Arcade, Weather, Media & Status Icons (standard row-major library hex)
  var EXTRA_ICONS = [
    // Arcade & Animation Pairs
    { label: 'Pac Open', hex: '0x3c7efcf8f8fc7e3c' },
    { label: 'Pac Shut', hex: '0x3c7effffffff7e3c' },
    { label: 'Ghost 1', hex: '0x3c7edbffffffffff' },
    { label: 'Ghost 2', hex: '0x3c7edbffffffdb66' },
    { label: 'Invader 1', hex: '0x183c7edbff245aa5' },
    { label: 'Invader 2', hex: '0x183c7edbff5a8142' },
    { label: 'Heart Sm', hex: '0x0000367f3e1c0800' },
    { label: 'Heart Lg', hex: '0x66ffffffffff7e3c' },

    // Weather & Time
    { label: 'Sun', hex: '0x995a3cffe73c5a99' },
    { label: 'Moon', hex: '0x1c3e787070783e1c' },
    { label: 'Cloud', hex: '0x00001c3e7fffff00' },
    { label: 'Rain', hex: '0x1c3e7fff00489024' },
    { label: 'Bolt', hex: '0x0c18307e0c183000' },
    { label: 'Snowflake', hex: '0x995a3cff3c5a9900' },
    { label: 'Hourglass', hex: '0xff7e3c18183c7eff' },

    // Media & Device Status
    { label: 'Play', hex: '0x2030383c38302000' },
    { label: 'Pause', hex: '0x6666666666666600' },
    { label: 'Stop', hex: '0x007e7e7e7e7e7e00' },
    { label: 'Vol', hex: '0x1030f0f0f0301000' },
    { label: 'Vol Mute', hex: '0x1030f5f2f5301000' },
    { label: 'Vol Med', hex: '0x1034f2f2f2341000' },
    { label: 'Vol Loud', hex: '0x1231f1f1f1311200' },
    { label: 'Wi-Fi', hex: '0x3c42992442181800' },
    { label: 'Lock', hex: '0x3c4242ffdbdbff00' },
    { label: 'Unlock', hex: '0x3c4202ffdbdbff00' },
    { label: 'Cross', hex: '0x8142241818244281' }
  ];


  var LIBRARY = {
    set1a: DIGITS,
    set1b: LETTERS,
    set1c: SIGNS,
    set2a: DIGITS_SET2,
    set2b: LETTERS_SET2,
    set2c: SIGNS_SET2,
    set2d: OTHER_SET2,
    set3a: DIGITS_SET3,
    set3b: ICONS_SET3,
    set3c: EXTRA_ICONS
  };

  // Internal 2D matrix is column-major: board[col][row]
  // Display (col=0, row=0) -> bit 0 (LSB) of byte 0 (Byte 1)
  // Display (col=7, row=7) -> bit 7 (MSB) of byte 7 (Byte 8)
  function createEmptyBoard() {
    var b = [];
    for (var col = 0; col < 8; col++) {
      b.push([0, 0, 0, 0, 0, 0, 0, 0]);
    }
    return b;
  }

  function cloneBoard(b) {
    return b.map(function (colArr) {
      return colArr.slice();
    });
  }

  function libraryHexToBoard(hexStr) {
    var clean = hexStr.trim().replace(/^0x/i, '').replace(/n$/i, '').padStart(16, '0');
    var board = createEmptyBoard();
    for (var row = 0; row < 8; row++) {
      var byteVal = parseInt(clean.slice(row * 2, row * 2 + 2), 16) || 0;
      for (var col = 0; col < 8; col++) {
        board[col][row] = (byteVal >> (7 - col)) & 1;
      }
    }
    return board;
  }

  // Serializes each column/byte with row 0 = bit 0 (LSB) .. row 7 = bit 7 (MSB)
  function boardToBytes(b) {
    var bytes = [];
    for (var col = 0; col < 8; col++) {
      var byteVal = 0;
      for (var row = 0; row < 8; row++) {
        if (b[col][row]) {
          byteVal |= (1 << row);
        }
      }
      bytes.push(byteVal);
    }
    return bytes;
  }

  function bytesToBoard(bytes) {
    var board = createEmptyBoard();
    for (var col = 0; col < 8; col++) {
      var byteVal = Number(bytes[col]) & 0xff;
      for (var row = 0; row < 8; row++) {
        board[col][row] = (byteVal >> row) & 1;
      }
    }
    return board;
  }

  function boardToRawHex16(b) {
    var bytes = boardToBytes(b);
    var hex = '';
    for (var i = 0; i < 8; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex;
  }

  function boardToHex64(b) {
    return '0x' + boardToRawHex16(b) + 'n';
  }

  function hex64ToBoard(hexStr) {
    var clean = hexStr.trim().replace(/^0x/i, '').replace(/n$/i, '').padStart(16, '0');
    var bytes = [];
    for (var i = 0; i < 8; i++) {
      bytes.push(parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0);
    }
    return bytesToBoard(bytes);
  }

  function rotate90CCW(b) {
    var out = createEmptyBoard();
    for (var col = 0; col < 8; col++) {
      for (var row = 0; row < 8; row++) {
        out[col][row] = b[7 - row][col];
      }
    }
    return out;
  }

  function rotate90CW(b) {
    var out = createEmptyBoard();
    for (var col = 0; col < 8; col++) {
      for (var row = 0; row < 8; row++) {
        out[col][row] = b[row][7 - col];
      }
    }
    return out;
  }

  function createFrame(b, label) {
    return {
      board: cloneBoard(b),
      label: label || ''
    };
  }
    
  function init() {
    var ledColor = LED_COLORS[0].value;
    var board = createEmptyBoard();
    var currentLabel = '';
    var frames = [createFrame(createEmptyBoard(), '')];
    var activeFrameIndex = 0;
    var isPainting = false;
    var paintValue = 1;
    var playTimer = null;
    var dragSourceIndex = null;
    var cellRefs = [];
    var isApplyingHash = false;

    var chkWrapShift = document.getElementById('chkWrapShift');
    var colorBar = document.getElementById('colorBar');
    var matrixTable = document.getElementById('matrixTable');
    var liveHexInput = document.getElementById('liveHexInput');
    var codeOutput = document.getElementById('codeOutput');
    var exportScope = document.getElementById('exportScope');
    var exportFormat = document.getElementById('exportFormat');
    var chkMultilineElements = document.getElementById('chkMultilineElements');
    var chkRotateCW = document.getElementById('chkRotateCW');
    var frameStrip = document.getElementById('frameStrip');
    var btnPlay = document.getElementById('btnPlay');
    var frameDelay = document.getElementById('frameDelay');
    var copyStatus = document.getElementById('copyStatus');


    var btnAbout = document.getElementById('btnAbout');
    var aboutDialog = document.getElementById('aboutDialog');
    var btnCloseAbout = document.getElementById('btnCloseAbout');

    if (btnAbout && aboutDialog) {
      btnAbout.addEventListener('click', function () {
        if (typeof aboutDialog.showModal === 'function') {
          aboutDialog.showModal();
        } else {
          aboutDialog.setAttribute('open', 'open');
        }
      });
    }

    if (btnCloseAbout && aboutDialog) {
      btnCloseAbout.addEventListener('click', function () {
        if (typeof aboutDialog.close === 'function') {
          aboutDialog.close();
        } else {
          aboutDialog.removeAttribute('open');
        }
      });
    }

    if (aboutDialog) {
      aboutDialog.addEventListener('click', function (e) {
        if (e.target === aboutDialog && typeof aboutDialog.close === 'function') {
          aboutDialog.close();
        }
      });
    }

    if (chkMultilineElements) {
      chkMultilineElements.addEventListener('change', updateCodeOutput);
    }
    
    function drawMiniCanvas(canvas, b, color) {
      var ctx = canvas.getContext('2d');
      var size = canvas.width;
      var step = size / 8;
      var radius = step * 0.36;
      ctx.clearRect(0, 0, size, size);
      for (var row = 0; row < 8; row++) {
        for (var col = 0; col < 8; col++) {
          ctx.beginPath();
          ctx.arc(col * step + step / 2, row * step + step / 2, radius, 0, Math.PI * 2);
          ctx.fillStyle = b[col][row] ? color : '#2c2c2c';
          ctx.fill();
        }
      }
    }

    function getExportBoard(b) {
      return chkRotateCW.checked ? rotate90CCW(b) : cloneBoard(b);
    }

    function findLibraryLabelForBoard(b) {
      var targetHex = boardToRawHex16(b);
      var setKeys = Object.keys(LIBRARY);
      for (var k = 0; k < setKeys.length; k++) {
        var items = LIBRARY[setKeys[k]];
        for (var i = 0; i < items.length; i++) {
          if (boardToRawHex16(libraryHexToBoard(items[i].hex)) === targetHex) {
            return items[i].label;
          }
        }
      }
      return '';
    }
    
    function syncUrlHash(pushHistory) {
      if (isApplyingHash) return;
      var isSingleDefaultBlank =
        frames.length === 1 && boardToRawHex16(frames[0].board) === '0000000000000000';

      var newHash = '';
      if (frames.length > 0 && !isSingleDefaultBlank) {
        newHash = '#' + frames.map(function (f) {
          return boardToRawHex16(f.board);
        }).join('|');
      }
      if (window.location.hash === newHash) return;

      if (newHash) {
        if (pushHistory && window.history && window.history.pushState) {
          window.history.pushState(null, '', newHash);
        } else {
          window.location.hash = newHash;
        }
      } else if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } else {
        window.location.hash = '';
      }
    }

    function loadFramesFromUrlHash() {
      var rawHash = (window.location.hash || '').replace(/^#/, '').trim();
      if (!rawHash) return false;

      var parts = rawHash.split('|').filter(function (part) {
        return /^[0-9a-fA-F]{16}$/.test(part.trim());
      });
      if (parts.length === 0) return false;

      isApplyingHash = true;
      try {
        stopPlayback();
        frames = parts.map(function (hex16) {
          var b = hex64ToBoard('0x' + hex16);
          return createFrame(b, findLibraryLabelForBoard(b));
        });
        activeFrameIndex = 0;
        board = cloneBoard(frames[0].board);
        currentLabel = frames[0].label;
        if (frames.length > 1) {
          exportScope.value = 'all';
        }
        renderAll(false);
        return true;
      } finally {
        isApplyingHash = false;
      }
    }

    function formatArrayElements(items, pad, multiline) {
      if (multiline) {
        return pad + '[\n' + pad + '  ' + items.join(',\n' + pad + '  ') + '\n' + pad + ']';
      }
      return pad + '[' + items.join(', ') + ']';
    }

    function formatSingleBoard(b, fmt, indent) {
      var pad = indent || '';
      var exp = getExportBoard(b);
      var bytes = boardToBytes(exp);
      var multiline = chkMultilineElements ? chkMultilineElements.checked : true;

      if (fmt === 'bigint') {
        return pad + boardToHex64(exp);
      }
      if (fmt === 'jsonBigint') {
        return pad + "'" + boardToHex64(exp) + "'";
      }
      if (fmt === 'hexByteRows') {
        var hexByteRows = bytes.map(function (v) {
          return '0x' + v.toString(16).padStart(2, '0').toUpperCase();
        });
        return formatArrayElements(hexByteRows, pad, multiline);
      }
      if (fmt === 'hexRows') {
        var hexRows = bytes.map(function (v) {
          return "'0x" + v.toString(16).padStart(2, '0').toUpperCase() + "'";
        });
        return formatArrayElements(hexRows, pad, multiline);
      }
      if (fmt === 'binByteRows') {
        var binByteRows = bytes.map(function (v) {
          return '0b' + v.toString(2).padStart(8, '0');
        });
        return formatArrayElements(binByteRows, pad, multiline);
      }
      if (fmt === 'binRows') {
        var binRows = bytes.map(function (v) {
          return "'0b" + v.toString(2).padStart(8, '0') + "'";
        });
        return formatArrayElements(binRows, pad, multiline);
      }
      if (fmt === 'decRows') {
        return formatArrayElements(bytes, pad, multiline);
      }
      var matrixRows = exp.map(function (colArr) {
        return '[' + colArr.slice().reverse().join(', ') + ']';
      });
      return formatArrayElements(matrixRows, pad, multiline);
    }

    function updateCodeOutput() {
      var fmt = exportFormat.value;
      var scope = exportScope.value;
      var multiline = chkMultilineElements ? chkMultilineElements.checked : true;

      if (scope === 'all') {
        if (frames.length === 0) {
          codeOutput.value = 'const FRAMES = []';
          return;
        }
        var isScalarFrame = (fmt === 'bigint' || fmt === 'jsonBigint');
        if (isScalarFrame && !multiline) {
          var inlineFrames = frames.map(function (f) {
            return formatSingleBoard(f.board, fmt, '');
          });
          codeOutput.value = 'const FRAMES = [' + inlineFrames.join(', ') + ']';
          return;
        }
        var formattedFrames = frames.map(function (f) {
          return formatSingleBoard(f.board, fmt, '  ');
        });
        codeOutput.value = 'const FRAMES = [\n' + formattedFrames.join(',\n') + '\n]';
      } else {
        if (activeFrameIndex < 0 || activeFrameIndex >= frames.length) {
          codeOutput.value = '[]';
          return;
        }
        codeOutput.value = formatSingleBoard(frames[activeFrameIndex].board, fmt, '');
      }
    }

    // Updates only the visual 8x8 grid and the live HEX readout below the matrix
    function renderGridOnly() {
      for (var row = 0; row < 8; row++) {
        for (var col = 0; col < 8; col++) {
          var cell = cellRefs[row][col];
          if (board[col][row]) {
            cell.classList.add('lit');
            cell.style.backgroundColor = ledColor;
          } else {
            cell.classList.remove('lit');
            cell.style.backgroundColor = '#2e2e2e';
          }
        }
      }
      if (liveHexInput) {
        liveHexInput.value = boardToHex64(getExportBoard(board));
      }
    }

    // Renders grid, live HEX readout, timeline thumbnails, code output, and optionally updates URL hash
    function renderAll(updateHash) {
      renderGridOnly();
      renderTimeline();
      updateCodeOutput();
      if (updateHash !== false) {
        syncUrlHash(true);
      }
    }

    function renderColorSwatches() {
      colorBar.innerHTML = '';
      LED_COLORS.forEach(function (c) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'swatch' + (c.value === ledColor ? ' selected' : '');
        btn.style.backgroundColor = c.value;
        btn.title = c.name;
        btn.addEventListener('click', function () {
          ledColor = c.value;
          renderColorSwatches();
          renderGridOnly();
          renderTimeline();
          renderLibrary();
        });
        colorBar.appendChild(btn);
      });
    }

    function buildMatrixTable() {
      matrixTable.innerHTML = '';
      cellRefs = [];

      var thead = document.createElement('thead');
      var headRow = document.createElement('tr');
      var corner = document.createElement('th');
      headRow.appendChild(corner);

      for (var col = 0; col < 8; col++) {
        (function (colIdx) {
          var th = document.createElement('th');
          var colBtn = document.createElement('button');
          colBtn.type = 'button';
          colBtn.className = 'axis-btn';
          colBtn.textContent = String(colIdx);
          colBtn.title = 'Toggle column ' + colIdx;
          colBtn.addEventListener('click', function () {
            var anyOff = board[colIdx].some(function (v) { return !v; });
            var target = anyOff ? 1 : 0;
            for (var r = 0; r < 8; r++) {
              board[colIdx][r] = target;
            }
            currentLabel = '';
            renderGridOnly();
          });
          th.appendChild(colBtn);
          headRow.appendChild(th);
        })(col);
      }
      thead.appendChild(headRow);
      matrixTable.appendChild(thead);

      var tbody = document.createElement('tbody');
      for (var row = 0; row < 8; row++) {
        var tr = document.createElement('tr');
        var rowHeader = document.createElement('th');
        (function (rowIdx) {
          var rowBtn = document.createElement('button');
          rowBtn.type = 'button';
          rowBtn.className = 'axis-btn';
          rowBtn.textContent = String(rowIdx);
          rowBtn.title = 'Toggle row ' + rowIdx;
          rowBtn.addEventListener('click', function () {
            var anyOff = false;
            for (var c = 0; c < 8; c++) {
              if (!board[c][rowIdx]) anyOff = true;
            }
            var target = anyOff ? 1 : 0;
            for (var c2 = 0; c2 < 8; c2++) {
              board[c2][rowIdx] = target;
            }
            currentLabel = '';
            renderGridOnly();
          });
          rowHeader.appendChild(rowBtn);
        })(row);
        tr.appendChild(rowHeader);

        var rowCells = [];
        for (var col2 = 0; col2 < 8; col2++) {
          (function (rowIdx, colIdx) {
            var td = document.createElement('td');
            var cell = document.createElement('div');
            cell.className = 'led-cell';
            cell.setAttribute('role', 'button');
            cell.setAttribute('tabindex', '0');
            cell.setAttribute('aria-label', 'Column ' + colIdx + ' Row ' + rowIdx);

            cell.addEventListener('mousedown', function (e) {
              e.preventDefault();
              isPainting = true;
              paintValue = board[colIdx][rowIdx] ? 0 : 1;
              board[colIdx][rowIdx] = paintValue;
              currentLabel = '';
              renderGridOnly();
            });

            cell.addEventListener('mouseenter', function () {
              if (isPainting) {
                board[colIdx][rowIdx] = paintValue;
                renderGridOnly();
              }
            });

            cell.addEventListener('keydown', function (e) {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                board[colIdx][rowIdx] = board[colIdx][rowIdx] ? 0 : 1;
                currentLabel = '';
                renderGridOnly();
              }
            });

            td.appendChild(cell);
            tr.appendChild(td);
            rowCells.push(cell);
          })(row, col2);
        }
        cellRefs.push(rowCells);
        tbody.appendChild(tr);
      }
      matrixTable.appendChild(tbody);

      window.addEventListener('mouseup', function () {
        isPainting = false;
      });
    }

    function renderLibrary() {
      Object.keys(LIBRARY).forEach(function (key) {
        var container = document.getElementById('lib-' + key);
        if (!container) return;
        container.innerHTML = '';
        LIBRARY[key].forEach(function (item) {
          var tile = document.createElement('div');
          tile.className = 'lib-tile';
          tile.title = 'Load ' + item.label;
          var canvas = document.createElement('canvas');
          canvas.width = 40;
          canvas.height = 40;
          var itemBoard = libraryHexToBoard(item.hex);
          drawMiniCanvas(canvas, itemBoard, ledColor);
          var lbl = document.createElement('span');
          lbl.textContent = item.label;
          tile.appendChild(canvas);
          tile.appendChild(lbl);
          tile.addEventListener('click', function () {
            board = cloneBoard(itemBoard);
            currentLabel = item.label;
            renderGridOnly();
          });
          tile.addEventListener('dblclick', function () {
            stopPlayback();
            frames.push(createFrame(itemBoard, item.label));
            activeFrameIndex = frames.length - 1;
            board = cloneBoard(itemBoard);
            currentLabel = item.label;
            renderAll(true);
          });
          container.appendChild(tile);
        });
      });
    }

    function renderTimeline() {
      frameStrip.innerHTML = '';
      frames.forEach(function (f, idx) {
        var card = document.createElement('div');
        card.className = 'frame-card' + (idx === activeFrameIndex ? ' active' : '');
        card.draggable = true;

        var canvas = document.createElement('canvas');
        canvas.width = 56;
        canvas.height = 56;
        drawMiniCanvas(canvas, f.board, ledColor);

        var label = document.createElement('span');
        label.textContent = f.label ? '#' + (idx + 1) + ': ' + f.label : '#' + (idx + 1);
        label.title = label.textContent;

        card.appendChild(canvas);
        card.appendChild(label);

        card.addEventListener('click', function () {
          activeFrameIndex = idx;
          board = cloneBoard(frames[idx].board);
          currentLabel = frames[idx].label || '';
          renderAll(false);
        });

        card.addEventListener('dragstart', function () {
          dragSourceIndex = idx;
        });

        card.addEventListener('dragover', function (e) {
          e.preventDefault();
          card.classList.add('drag-over');
        });

        card.addEventListener('dragleave', function () {
          card.classList.remove('drag-over');
        });

        card.addEventListener('drop', function (e) {
          e.preventDefault();
          card.classList.remove('drag-over');
          if (dragSourceIndex !== null && dragSourceIndex !== idx) {
            var moved = frames.splice(dragSourceIndex, 1)[0];
            frames.splice(idx, 0, moved);
            activeFrameIndex = idx;
            board = cloneBoard(frames[activeFrameIndex].board);
            currentLabel = frames[activeFrameIndex].label || '';
            renderAll(true);
          }
          dragSourceIndex = null;
        });

        frameStrip.appendChild(card);
      });
    }

    function stopPlayback() {
      if (playTimer !== null) {
        clearInterval(playTimer);
        playTimer = null;
        btnPlay.textContent = '▶ Play';
      }
    }

    // Accordion toggles
    var headers = document.querySelectorAll('.accordion-header');
    headers.forEach(function (hdr) {
      hdr.addEventListener('click', function () {
        var targetId = 'lib-' + hdr.getAttribute('data-set');
        var body = document.getElementById(targetId);
        var isOpen = body.classList.contains('open');
        document.querySelectorAll('.accordion-header').forEach(function (h) {
          h.classList.remove('active');
        });
        document.querySelectorAll('.accordion-body').forEach(function (b) {
          b.classList.remove('open');
        });
        if (!isOpen) {
          hdr.classList.add('active');
          body.classList.add('open');
        }
      });
    });

    // "+ Add All" buttons append all items in the chosen set after the last frame
    var addAllButtons = document.querySelectorAll('.add-all-btn');
    addAllButtons.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        stopPlayback();
        var setKey = btn.getAttribute('data-add-set');
        var items = LIBRARY[setKey];
        if (!items || items.length === 0) return;

        var startIndex = frames.length;
        items.forEach(function (item) {
          frames.push(createFrame(libraryHexToBoard(item.hex), item.label));
        });
        activeFrameIndex = startIndex;
        board = cloneBoard(frames[activeFrameIndex].board);
        currentLabel = frames[activeFrameIndex].label;
        renderAll(true);
      });
    });

    // Directional shifts (wrap around when chkWrapShift is checked; otherwise fill with 0s)
    document.getElementById('btnUp').addEventListener('click', function () {
      var wrap = chkWrapShift && chkWrapShift.checked;
      for (var col = 0; col < 8; col++) {
        var topBit = board[col].shift();
        board[col].push(wrap ? topBit : 0);
      }
      currentLabel = '';
      renderGridOnly();
    });

    document.getElementById('btnDown').addEventListener('click', function () {
      var wrap = chkWrapShift && chkWrapShift.checked;
      for (var col = 0; col < 8; col++) {
        var bottomBit = board[col].pop();
        board[col].unshift(wrap ? bottomBit : 0);
      }
      currentLabel = '';
      renderGridOnly();
    });

    document.getElementById('btnLeft').addEventListener('click', function () {
      var wrap = chkWrapShift && chkWrapShift.checked;
      var leftCol = board.shift();
      board.push(wrap ? leftCol : [0, 0, 0, 0, 0, 0, 0, 0]);
      currentLabel = '';
      renderGridOnly();
    });

    document.getElementById('btnRight').addEventListener('click', function () {
      var wrap = chkWrapShift && chkWrapShift.checked;
      var rightCol = board.pop();
      board.unshift(wrap ? rightCol : [0, 0, 0, 0, 0, 0, 0, 0]);
      currentLabel = '';
      renderGridOnly();
    });

    document.getElementById('btnRotateCCW').addEventListener('click', function () {
      board = rotate90CCW(board);
      currentLabel = '';
      renderGridOnly();
    });

    document.getElementById('btnRotateCW').addEventListener('click', function () {
      board = rotate90CW(board);
      currentLabel = '';
      renderGridOnly();
    });

    document.getElementById('btnInvert').addEventListener('click', function () {
      board = board.map(function (colArr) {
        return colArr.map(function (v) { return v ? 0 : 1; });
      });
      currentLabel = '';
      renderGridOnly();
    });

    document.getElementById('btnFill').addEventListener('click', function () {
      board = board.map(function () { return [1, 1, 1, 1, 1, 1, 1, 1]; });
      currentLabel = '';
      renderGridOnly();
    });

    document.getElementById('btnClear').addEventListener('click', function () {
      board = createEmptyBoard();
      currentLabel = '';
      renderGridOnly();
    });
    
    chkRotateCW.addEventListener('change', function () {
      renderGridOnly();
      updateCodeOutput();
    });
    
    exportScope.addEventListener('change', updateCodeOutput);
    exportFormat.addEventListener('change', updateCodeOutput);

    if (liveHexInput) {
      liveHexInput.addEventListener('change', function () {
        var rawHex = liveHexInput.value.trim().replace(/^0x/i, '').replace(/n$/i, '');
        if (/^[0-9a-fA-F]{16}$/.test(rawHex)) {
          var parsedBoard = hex64ToBoard('0x' + rawHex);
          board = chkRotateCW.checked ? rotate90CW(parsedBoard) : parsedBoard;
          currentLabel = findLibraryLabelForBoard(board);
          renderGridOnly();
        } else {
          renderGridOnly();
        }
      });
    }

    document.getElementById('btnCopy').addEventListener('click', function () {
      codeOutput.select();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(codeOutput.value).then(function () {
          copyStatus.textContent = 'Copied!';
          setTimeout(function () { copyStatus.textContent = ''; }, 1500);
        });
      } else {
        document.execCommand('copy');
        copyStatus.textContent = 'Copied!';
        setTimeout(function () { copyStatus.textContent = ''; }, 1500);
      }
    });

    function parseSingleFrameValue(val) {
      var parsedBoard = null;
      if (typeof val === 'string' && /^0x[0-9a-fA-F]{16}n?$/i.test(val.trim())) {
        parsedBoard = hex64ToBoard(val);
      } else if (Array.isArray(val) && val.length === 8) {
        if (Array.isArray(val[0]) && val[0].length === 8 && val.every(function (r) { return Array.isArray(r) && r.length === 8; })) {
          parsedBoard = val.map(function (colArr) {
            return colArr.slice().reverse().map(function (v) { return v ? 1 : 0; });
          });
        } else if (val.every(function (v) { return typeof v === 'number' || typeof v === 'string'; })) {
          parsedBoard = bytesToBoard(val);
        }
      }
      if (!parsedBoard) return null;
      return chkRotateCW.checked ? rotate90CW(parsedBoard) : parsedBoard;
    }

    codeOutput.addEventListener('change', function () {
      var raw = codeOutput.value.trim();
      try {
        if (/^0x[0-9a-fA-F]{16}n?$/i.test(raw)) {
          var singleHex = parseSingleFrameValue(raw);
          if (singleHex) {
            board = singleHex;
            currentLabel = findLibraryLabelForBoard(board);
            renderGridOnly();
          }
          return;
        }

        var expr = raw
          .replace(/^(?:const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*/i, '')
          .replace(/;\s*$/, '')
          .trim();

        var normalized = expr
          .replace(/\b0x([0-9a-fA-F]{16})n?\b/gi, function (_, h) { return '"0x' + h + 'n"'; })
          .replace(/\b0x([0-9a-fA-F]{1,2})\b/gi, function (_, h) { return String(parseInt(h, 16)); })
          .replace(/\b0b([01]{1,8})\b/gi, function (_, b) { return String(parseInt(b, 2)); })
          .replace(/'/g, '"')
          .replace(/,\s*([\]}])/g, '$1');

        var parsed = JSON.parse(normalized);
        if (!Array.isArray(parsed)) return;

        var isMultiFrame = false;
        if (parsed.length > 0) {
          if (typeof parsed[0] === 'string' && /^0x[0-9a-fA-F]{16}n?$/i.test(parsed[0])) {
            isMultiFrame = true;
          } else if (Array.isArray(parsed[0]) && parsed[0].length === 8) {
            if (Array.isArray(parsed[0][0]) || parsed.length !== 8) {
              isMultiFrame = true;
            }
          }
        }

        if (isMultiFrame) {
          var importedFrames = [];
          for (var i = 0; i < parsed.length; i++) {
            var fb = parseSingleFrameValue(parsed[i]);
            if (fb) importedFrames.push(fb);
          }
          if (importedFrames.length > 0) {
            stopPlayback();
            frames = importedFrames.map(function (fb) {
              return createFrame(fb, findLibraryLabelForBoard(fb));
            });
            activeFrameIndex = 0;
            board = cloneBoard(frames[0].board);
            currentLabel = frames[0].label;
            exportScope.value = 'all';
            renderAll(true);
          }
        } else {
          var singleFrame = parseSingleFrameValue(parsed);
          if (singleFrame) {
            board = singleFrame;
            currentLabel = findLibraryLabelForBoard(board);
            renderGridOnly();
          }
        }
      } catch (e) {
        // Ignore incomplete user typing until valid
      }
    });

    function getValidDelay() {
      var raw = Number(frameDelay.value);
      if (!Number.isFinite(raw) || frameDelay.value.trim() === '') {
        raw = 250;
      }
      var clamped = Math.min(5000, Math.max(10, Math.round(raw)));
      frameDelay.value = String(clamped);
      return clamped;
    }

    function advancePlaybackFrame() {
      activeFrameIndex = (activeFrameIndex + 1) % frames.length;
      board = cloneBoard(frames[activeFrameIndex].board);
      currentLabel = frames[activeFrameIndex].label || '';
      renderAll(false);
    }

    frameDelay.addEventListener('change', function () {
      var ms = getValidDelay();
      if (playTimer !== null) {
        stopPlayback();
        btnPlay.textContent = '■ Stop';
        playTimer = setInterval(advancePlaybackFrame, ms);
      }
    });

    btnPlay.addEventListener('click', function () {
      if (playTimer !== null) {
        stopPlayback();
        return;
      }
      if (frames.length === 0) return;
      var ms = getValidDelay();
      btnPlay.textContent = '■ Stop';
      playTimer = setInterval(advancePlaybackFrame, ms);
    });

    document.getElementById('btnInsert').addEventListener('click', function () {
      stopPlayback();
      var insertPos = activeFrameIndex >= 0 ? activeFrameIndex + 1 : 0;
      frames.splice(insertPos, 0, createFrame(board, currentLabel));
      activeFrameIndex = insertPos;
      renderAll(true);
    });

    document.getElementById('btnUpdate').addEventListener('click', function () {
      if (activeFrameIndex >= 0 && activeFrameIndex < frames.length) {
        frames[activeFrameIndex] = createFrame(board, currentLabel);
        renderTimeline();
        updateCodeOutput();
        syncUrlHash(true);
      } else {
        frames = [createFrame(board, currentLabel)];
        activeFrameIndex = 0;
        renderAll(true);
      }
    });

    document.getElementById('btnDelete').addEventListener('click', function () {
      stopPlayback();
      if (frames.length === 0 || activeFrameIndex < 0) return;
      frames.splice(activeFrameIndex, 1);
      if (frames.length === 0) {
        activeFrameIndex = -1;
        board = createEmptyBoard();
        currentLabel = '';
      } else {
        if (activeFrameIndex >= frames.length) {
          activeFrameIndex = frames.length - 1;
        }
        board = cloneBoard(frames[activeFrameIndex].board);
        currentLabel = frames[activeFrameIndex].label || '';
      }
      renderAll(true);
    });

    document.getElementById('btnClearFrames').addEventListener('click', function () {
      stopPlayback();
      frames = [];
      activeFrameIndex = -1;
      board = createEmptyBoard();
      currentLabel = '';
      renderAll(true);
    });
    
    function handleHistoryNavigation() {
      if (!loadFramesFromUrlHash()) {
        stopPlayback();
        frames = [];
        activeFrameIndex = -1;
        board = createEmptyBoard();
        currentLabel = '';
        renderAll(false);
      }
    }

    window.addEventListener('hashchange', handleHistoryNavigation);
    window.addEventListener('popstate', handleHistoryNavigation);

    buildMatrixTable();
    renderColorSwatches();
    renderLibrary();
    if (!loadFramesFromUrlHash()) {
      renderAll(false);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
