local key = KEYS[1]
if KEYS[2] then
    if redis.call("EXISTS", KEYS[2]) == 0 or redis.call("RENAMENX", KEYS[2], key) == 0 then
        return 0
    end
else
    local exists = redis.call("EXISTS", key) == 1
    if exists == (ARGV[1] == "new") then
        return 0
    end
end

local nextField = 4 + 2 * tonumber(ARGV[3])
for i = 4, nextField - 1, 2 do
    redis.call("HSET", key, ARGV[i], ARGV[i + 1])
end
for i = nextField, #ARGV do
    redis.call("HDEL", key, ARGV[i])
end
if ARGV[2] == "persist" then
    redis.call("PERSIST", key)
else
    redis.call("PEXPIREAT", key, ARGV[2])
end
return 1
