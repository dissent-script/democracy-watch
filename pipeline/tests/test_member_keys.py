from democracy_watch.sources import parse_member_list


def test_letter_prefixed_member_keys_are_kept():
    html = """
    <table>
      <tr>
        <td><a href="showpage.cfm?section=/depute&amp;language=fr&amp;cfm=cvview54.cfm?key=O1078&amp;lactivity=56"><b>Legasse Dimitri</b></a></td>
        <td>PS</td>
      </tr>
      <tr>
        <td><a href="showpage.cfm?section=/depute&amp;language=fr&amp;cfm=cvview54.cfm?key=07757&amp;lactivity=56"><b>Aerts Staf</b></a></td>
        <td>Ecolo-Groen</td>
      </tr>
    </table>
    """.encode("utf-8")
    members = parse_member_list(html, 56)
    by_name = {f"{m.last_name} {m.first_name}": m for m in members}
    assert by_name["Legasse Dimitri"].key == "O1078"
    assert by_name["Aerts Staf"].key == "07757"
    assert by_name["Legasse Dimitri"].photo_url.endswith("/O1078.jpg")
