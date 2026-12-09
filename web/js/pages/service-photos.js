/* Service pictures shared by the customer site and the Owner Portal, so both show the same picture for a service.
   An owner-uploaded picture (image_url) always wins; without one, a real studio nail photo in web/img/<key>.webp
   is matched to the service by its name and category. */
(function () {
  var SVPH = [
    [/kids/i, "hearts"], [/french/i, "french"], [/cat-eye|velvet/i, "mauve"],
    [/soft ?gel|extension|polygel/i, "emerald"], [/biab|builder|milky/i, "milky"],
    [/self-care|spa|paraffin/i, "seashell"], [/full glam|package|combo/i, "berry"],
    [/glitter|gold|flake/i, "goldflake"], [/hand-painted|painted/i, "candy"],
    [/complex|burgundy|wine/i, "wine"], [/super|holiday|christmas/i, "holiday"],
    [/character|custom|anime|cartoon/i, "fruit"], [/3d floral|floral|flower/i, "florals"],
    [/charm|pearl|lace|ribbon/i, "lace"], [/3d|emboss|sculpt/i, "dark"],
    [/sticker|decal|star/i, "star"], [/chrome|mirror|aurora/i, "cobalt"],
    [/ombre|gradient|aura/i, "ombre"], [/gel/i, "blue"],
    [/pedi/i, "seashell"], [/mani|classic|regular|basic/i, "milky"],
  ];
  var SVPOOL = ["french", "milky", "florals", "mauve", "goldflake", "ombre", "seashell", "berry", "blue", "candy", "cobalt", "emerald", "fruit", "hearts", "holiday", "lace", "star", "wine", "dark"];

  /** The bundled studio photo for a service ({ id, n: name, g: category }). */
  function svPhotoFor(s) {
    s = s || {};
    var text = (s.n || "") + " " + (s.g || "");
    var hit = null;
    for (var i = 0; i < SVPH.length; i++) if (SVPH[i][0].test(text)) { hit = SVPH[i]; break; }
    var key = hit ? hit[1] : SVPOOL[Math.abs(Number(s.id) || 0) % SVPOOL.length];
    return "img/" + key + ".webp";
  }

  /** The picture to show for a service: the owner's uploaded one, else the matching studio photo. */
  function svPictureFor(s) {
    s = s || {};
    var c = s.image_url || s.imageUrl || s.photo_url || s.img || "";
    return typeof c === "string" && /^(https?:\/\/|data:image\/)/i.test(c) ? c : svPhotoFor(s);
  }

  window.svPhotoFor = svPhotoFor;
  window.svPictureFor = svPictureFor;
})();
