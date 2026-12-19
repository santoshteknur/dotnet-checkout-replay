def acceptable:
  def one_id: type=="array" and length>0 and all(.[]; type=="string" and length>0) and (unique|length)==1;
  (.orders|one_id) and (.charges|one_id);
if type != "array" or length == 0 then error("Supply at least one case") else . end
| if (map(.id) | unique | length) != length then error("Duplicate case ID") else . end
| map(if (.id|type) != "string" or (.expected|type) != "boolean" or (.trace|type) != "object"
      then error("Malformed case") else . end
      | {id, expected, actual: (.trace | acceptable)})
| map(select(.expected != .actual))
| if length > 0 then error(tostring) else "All verdicts match" end
